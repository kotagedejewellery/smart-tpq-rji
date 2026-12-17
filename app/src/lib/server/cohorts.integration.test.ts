import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent, listClasses, updateClass, transferStudent } from './master';
import { updateTeacherProfile } from './teachers';
import { classRoster, createCohort, deleteCohort, importPlacements, listCohorts, moveStudents, updateCohort } from './cohorts';
import { writeProfile } from './student-profile';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('angkatan, class rosters and class moves on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  async function actors() {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, other = `${id}-other`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [other, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    return { id, admin, teacher, other, guardian };
  }

  it('groups classes into an angkatan with a jilid, and keeps an angkatan with classes from being deleted', async () => {
    const { id, admin, teacher } = await actors();
    await expect(createCohort(db, teacher, { name: `${id} Angkatan` })).rejects.toMatchObject({ status: 403 });
    const cohort = await createCohort(db, admin, { name: `${id} Angkatan 1` });
    await expect(createCohort(db, admin, { name: `${id} angkatan 1` })).rejects.toMatchObject({ status: 409 });
    const cls = await createClass(db, admin, { name: `${id}-1A`, cohortId: cohort.id, jilid: "Al-Qur'an" });
    const loose = await createClass(db, admin, { name: `${id}-lama` });
    await expect(createClass(db, admin, { name: `${id}-x`, jilid: '9' })).rejects.toMatchObject({ status: 400 });
    await expect(createClass(db, admin, { name: `${id}-y`, cohortId: 'missing' })).rejects.toMatchObject({ status: 400 });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, cls.id]);
    await createStudent(db, admin, { name: 'Santri Satu', nis: `${id}-1`, classId: cls.id, startsOn: '2026-01-01' });

    const listed = (await listClasses(db, admin)).find(row => row.id === cls.id);
    expect(listed).toMatchObject({ cohortId: cohort.id, cohortName: `${id} Angkatan 1`, jilid: "Al-Qur'an", studentCount: 1, teachers: [teacher] });
    expect((await listClasses(db, admin)).find(row => row.id === loose.id)).toMatchObject({ cohortId: null, jilid: null, studentCount: 0, teachers: [] });
    expect((await listCohorts(db, admin)).find(row => row.id === cohort.id)).toMatchObject({ name: `${id} Angkatan 1`, classCount: 1 });

    expect(await updateClass(db, admin, loose.id, { cohortId: cohort.id, jilid: '5' })).toMatchObject({ cohortId: cohort.id, jilid: '5', name: `${id}-lama` });
    expect(await updateClass(db, admin, loose.id, { cohortId: null })).toMatchObject({ cohortId: null, jilid: '5' });
    expect((await db.query(`select after_data from class_audit where class_id = $1 order by created_at desc limit 1`, [loose.id])).rows[0].after_data).toMatchObject({ cohortId: null, jilid: '5' });

    expect(await updateCohort(db, admin, cohort.id, { name: `${id} Angkatan Satu` })).toMatchObject({ name: `${id} Angkatan Satu` });
    await expect(deleteCohort(db, admin, cohort.id)).rejects.toMatchObject({ status: 409 });
    const empty = await createCohort(db, admin, { name: `${id} Kosong` });
    expect(await deleteCohort(db, admin, empty.id)).toMatchObject({ deleted: true });
    expect((await db.query('select action from cohort_audit where cohort_id = $1 order by created_at', [empty.id])).rows.map(r => r.action)).toEqual(['cohort_created', 'cohort_deleted']);
  }, 30000);

  it('lists a class roster with bin/binti and the father name for admin and the assigned teacher only', async () => {
    const { id, admin, teacher, other, guardian } = await actors();
    const cohort = await createCohort(db, admin, { name: `${id} Angkatan` });
    const cls = await createClass(db, admin, { name: `${id}-1A`, cohortId: cohort.id, jilid: '3' });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, cls.id]);
    const boy = await createStudent(db, admin, { name: 'Gibran Uji', nis: `${id}-1`, classId: cls.id, startsOn: '2026-01-01' });
    const girl = await createStudent(db, admin, { name: 'Annisa Uji', nis: `${id}-2`, classId: cls.id, startsOn: '2026-01-01' });
    await createStudent(db, admin, { name: 'Belum Mulai', nis: `${id}-3`, classId: cls.id, startsOn: '2999-01-01' });
    const client = await db.connect();
    try {
      await client.query('begin');
      await writeProfile(client, admin, boy.id, { gender: 'L', fatherName: 'Yunianto' }, []);
      await writeProfile(client, admin, girl.id, { gender: 'P' }, []);
      await client.query('commit');
    } finally { client.release(); }

    const roster = await classRoster(db, teacher, cls.id);
    expect(roster.class).toMatchObject({ id: cls.id, name: `${id}-1A`, cohortName: `${id} Angkatan`, jilid: '3', teachers: [teacher] });
    expect(roster.students.map(s => [s.name, s.gender, s.fatherName])).toEqual([['Annisa Uji', 'P', null], ['Gibran Uji', 'L', 'Yunianto']]);
    expect((await classRoster(db, admin, cls.id)).students).toHaveLength(2);
    // With a gender in Profil Saya, the wali kelas is named with Ustadz/Ustadzah, as in Jadwal KBM and menu Guru.
    await updateTeacherProfile(db, admin, teacher, { gender: 'P', birthPlace: '', birthDate: '', phone: '', address: '', education: '', startedOn: '', version: 0 });
    expect((await classRoster(db, admin, cls.id)).class.teachers).toEqual([`Ustadzah ${teacher}`]);
    expect((await listClasses(db, admin)).find(row => row.id === cls.id)?.teachers).toEqual([`Ustadzah ${teacher}`]);
    await expect(classRoster(db, other, cls.id)).rejects.toMatchObject({ status: 404 });
    await expect(classRoster(db, guardian, cls.id)).rejects.toMatchObject({ status: 404 });
  }, 30000);

  it('moves selected students together with a reason, all or nothing, and only from the class they are in', async () => {
    const { id, admin, teacher } = await actors();
    const from = await createClass(db, admin, { name: `${id}-1A` });
    const to = await createClass(db, admin, { name: `${id}-1B` });
    const elsewhere = await createClass(db, admin, { name: `${id}-1C` });
    const a = await createStudent(db, admin, { name: 'A', nis: `${id}-1`, classId: from.id, startsOn: '2026-01-01' });
    const b = await createStudent(db, admin, { name: 'B', nis: `${id}-2`, classId: from.id, startsOn: '2026-01-01' });
    const c = await createStudent(db, admin, { name: 'C', nis: `${id}-3`, classId: elsewhere.id, startsOn: '2026-01-01' });
    const input = { studentIds: [a.id, b.id], classId: to.id, startsOn: '2026-08-01', reason: 'Kemampuan di atas kelas' };

    await expect(moveStudents(db, teacher, from.id, input)).rejects.toMatchObject({ status: 403 });
    await expect(moveStudents(db, admin, from.id, { ...input, studentIds: [a.id, c.id] })).rejects.toMatchObject({ status: 409 });
    expect((await db.query('select count(*)::int as n from class_enrollment where student_id = $1', [a.id])).rows[0].n).toBe(1);
    await expect(moveStudents(db, admin, from.id, { ...input, studentIds: [] })).rejects.toMatchObject({ status: 400 });
    await expect(moveStudents(db, admin, from.id, { ...input, classId: from.id })).rejects.toMatchObject({ status: 400 });

    expect(await moveStudents(db, admin, from.id, input)).toEqual({ moved: 2 });
    expect((await db.query(`select class_id, starts_on::text, ends_on::text from class_enrollment where student_id = $1 order by starts_on`, [a.id])).rows)
      .toEqual([{ class_id: from.id, starts_on: '2026-01-01', ends_on: '2026-07-31' }, { class_id: to.id, starts_on: '2026-08-01', ends_on: null }]);
    expect((await db.query(`select after_data from student_audit where student_id = $1 and action = 'class_transferred'`, [b.id])).rows[0].after_data)
      .toMatchObject({ classId: to.id, startsOn: '2026-08-01', reason: 'Kemampuan di atas kelas' });

    // The single-student move keeps working and records an optional reason too.
    await transferStudent(db, admin, c.id, { classId: to.id, startsOn: '2026-08-01', reason: 'Salah kelas' });
    expect((await db.query(`select after_data from student_audit where student_id = $1 and action = 'class_transferred'`, [c.id])).rows[0].after_data).toMatchObject({ reason: 'Salah kelas' });
  }, 30000);

  it('imports placements from NIS and class name with a preview, skipping students already in that class', async () => {
    const { id, admin, teacher } = await actors();
    const old = await createClass(db, admin, { name: `${id} Angkatan 1` });
    const a1 = await createClass(db, admin, { name: `${id}-1A` });
    const b1 = await createClass(db, admin, { name: `${id}-1B` });
    const s1 = await createStudent(db, admin, { name: 'Satu', nis: `${id}-1`, classId: old.id, startsOn: '2026-01-01' });
    const s2 = await createStudent(db, admin, { name: 'Dua', nis: `${id}-2`, classId: old.id, startsOn: '2026-01-01' });
    await createStudent(db, admin, { name: 'Tiga', nis: `${id}-3`, classId: a1.id, startsOn: '2026-01-01' });
    const csv = `NIS,Kelas\n${id}-1,${id}-1A\n${id}-2,${id}-1b\n${id}-3,${id}-1A`;
    const input = { csv, startsOn: '2026-08-01', reason: 'Pembagian kelas' };

    await expect(importPlacements(db, teacher, input)).rejects.toMatchObject({ status: 403 });
    const preview = await importPlacements(db, admin, input);
    expect(preview).toMatchObject({ issues: [], moves: 2, skipped: 1 });
    expect(preview.rows!.map((r: { nis: string; from: string; to: string }) => [r.nis, r.from, r.to])).toEqual([[`${id}-1`, `${id} Angkatan 1`, `${id}-1A`], [`${id}-2`, `${id} Angkatan 1`, `${id}-1B`]]);
    expect((await db.query('select count(*)::int as n from class_enrollment where student_id = $1', [s1.id])).rows[0].n).toBe(1);

    const broken = await importPlacements(db, admin, { ...input, csv: `NIS,Kelas\n${id}-1,Tidak Ada\nTIDAK-ADA,${id}-1A\n${id}-2,${id}-1A\n${id}-2,${id}-1B` });
    expect(broken.issues).toEqual([
      'Baris 2 (NIS ' + `${id}-1` + '): kelas Tidak Ada tidak ditemukan.',
      'Baris 3: NIS TIDAK-ADA tidak ditemukan.',
      'Baris 5: NIS ' + `${id}-2` + ' duplikat dalam berkas.'
    ]);
    await expect(importPlacements(db, admin, { ...input, csv: broken ? `NIS,Kelas\n${id}-1,Tidak Ada` : '', confirmed: true })).rejects.toMatchObject({ status: 400 });
    await expect(importPlacements(db, admin, { ...input, csv: 'Nama,Kelas\nA,B' })).rejects.toMatchObject({ status: 400 });

    expect(await importPlacements(db, admin, { ...input, confirmed: true })).toEqual({ moved: 2, skipped: 1 });
    expect((await classRoster(db, admin, b1.id)).students.map(s => s.id)).toEqual([s2.id]);
    expect((await db.query(`select after_data from student_audit where student_id = $1 and action = 'class_transferred'`, [s1.id])).rows[0].after_data).toMatchObject({ classId: a1.id, reason: 'Pembagian kelas' });
  }, 30000);
});
