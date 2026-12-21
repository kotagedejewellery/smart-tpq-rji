import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent, deleteStudent, importStudents, transferStudent, updateClass, updateStudent } from './master';
import { createAccount, linkAccess, listAccounts, updateAccount } from './accounts';
import { listStudents } from './students';
import { createLesson } from './lessons';
import { createPeriod, deletePeriod, listPeriods } from './periods';
import { createReportCard } from './report-cards';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('student delete, account edit and period usage on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  async function actors() {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    return { id, admin, teacher };
  }

  it('deletes only students without history and keeps a deletion record', async () => {
    const { id, admin, teacher } = await actors();
    const cls = await createClass(db, admin, { name: `${id}-A` });
    const other = await createClass(db, admin, { name: `${id}-B` });
    const typo = await createStudent(db, admin, { name: 'Salah Ketik', classId: cls.id, startsOn: '2026-01-01', nis: `${id}-typo` });
    await expect(deleteStudent(db, teacher, typo.id)).rejects.toMatchObject({ status: 403 });
    expect(await deleteStudent(db, admin, typo.id)).toEqual({ id: typo.id, deleted: true });
    expect((await listStudents(db, admin)).some(row => row.id === typo.id)).toBe(false);
    expect((await db.query('select 1 from class_enrollment where student_id=$1', [typo.id])).rowCount).toBe(0);
    expect((await db.query('select before_data from student_deletion_audit where student_id=$1', [typo.id])).rows[0].before_data)
      .toMatchObject({ name: 'Salah Ketik', nis: `${id}-typo`, classId: cls.id });
    await expect(deleteStudent(db, admin, typo.id)).rejects.toMatchObject({ status: 404 });

    const withLesson = await createStudent(db, admin, { name: 'Ada Pertemuan', classId: cls.id, startsOn: '2026-01-01', nis: '' });
    await createLesson(db, admin, { classId: cls.id, date: '2026-02-02', number: 1 }, '9999-12-31');
    await expect(deleteStudent(db, admin, withLesson.id)).rejects.toMatchObject({ status: 409 });

    const moved = await createStudent(db, admin, { name: 'Pindah', classId: other.id, startsOn: '2026-01-01', nis: '' });
    await transferStudent(db, admin, moved.id, { classId: cls.id, startsOn: '2026-06-01' });
    await expect(deleteStudent(db, admin, moved.id)).rejects.toMatchObject({ status: 409 });

    await importStudents(db, admin, { csv: `NIS,Nama,Kelas\n${id}-imp,Impor,${other.name}`, startsOn: '2026-01-01', confirmed: true });
    const imported = (await listStudents(db, admin)).find(row => row.nis === `${id}-imp`)!;
    await expect(deleteStudent(db, admin, imported.id)).rejects.toMatchObject({ status: 409 });

    const linked = await createStudent(db, admin, { name: 'Ada Wali', classId: other.id, startsOn: '2026-01-01', nis: '' });
    const wali = await createAccount(db, admin, { name: 'Wali', email: `${id}-wali@example.test`, role: 'wali', password: 'password-uji-123' });
    await linkAccess(db, admin, { userId: wali.id, targetId: linked.id, role: 'wali' });
    await expect(deleteStudent(db, admin, linked.id)).rejects.toMatchObject({ status: 409 });
    expect((await listStudents(db, admin)).filter(row => [withLesson.id, moved.id, imported.id, linked.id].includes(row.id))).toHaveLength(4);
  }, 30000);

  it('lets admins correct a teacher or guardian name and email with an audit trail', async () => {
    const { id, admin, teacher } = await actors();
    const guru = await createAccount(db, admin, { name: 'Guru Lama', email: `${id}-guru@example.test`, role: 'guru', password: 'password-uji-123' });
    await createAccount(db, admin, { name: 'Lain', email: `${id}-lain@example.test`, role: 'wali', password: 'password-uji-123' });
    const input = { name: ' Guru Baru ', email: ` ${id.toUpperCase()}-BARU@Example.TEST ` };
    await expect(updateAccount(db, teacher, guru.id, input)).rejects.toMatchObject({ status: 403 });
    await expect(updateAccount(db, admin, admin, input)).rejects.toMatchObject({ status: 404 });
    await expect(updateAccount(db, admin, guru.id, { ...input, email: 'bukan-email' })).rejects.toMatchObject({ status: 400 });
    await expect(updateAccount(db, admin, guru.id, { ...input, email: `${id}-LAIN@example.test` })).rejects.toMatchObject({ status: 409 });
    expect(await updateAccount(db, admin, guru.id, input)).toEqual({ id: guru.id, name: 'Guru Baru', email: `${id}-baru@example.test` });
    expect((await listAccounts(db, admin)).find(row => row.id === guru.id)).toMatchObject({ name: 'Guru Baru', email: `${id}-baru@example.test`, role: 'guru' });
    expect((await db.query('select before_data, after_data from account_profile_audit where target_user_id=$1', [guru.id])).rows).toEqual([{
      before_data: { name: 'Guru Lama', email: `${id}-guru@example.test` }, after_data: { name: 'Guru Baru', email: `${id}-baru@example.test` }
    }]);
  }, 30000);

  it('marks periods already used by a report card', async () => {
    const { id, admin } = await actors();
    const year = 3000 + Math.floor(Math.random() * 5000);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-07-01`, endsOn: `${year}-12-31` });
    expect((await listPeriods(db, admin)).find(row => row.id === period.id)).toMatchObject({ used: false });
    const cls = await createClass(db, admin, { name: `${id}-rapor` });
    const student = await createStudent(db, admin, { name: 'Santri Rapor', classId: cls.id, startsOn: `${year}-07-01`, nis: '' });
    await createReportCard(db, admin, { studentId: student.id, periodId: period.id });
    expect((await listPeriods(db, admin)).find(row => row.id === period.id)).toMatchObject({ used: true });
  }, 30000);

  it('applies a rename and a status change independently so concurrent edits do not overwrite each other', async () => {
    const { id, admin } = await actors();
    const cls = await createClass(db, admin, { name: `${id}-awal` });
    await updateClass(db, admin, cls.id, { active: false });
    expect(await updateClass(db, admin, cls.id, { name: `${id}-baru` })).toMatchObject({ name: `${id}-baru`, active: false });
    await updateClass(db, admin, cls.id, { name: `${id}-lagi` });
    expect(await updateClass(db, admin, cls.id, { active: true })).toMatchObject({ name: `${id}-lagi`, active: true });
    await expect(updateClass(db, admin, cls.id, {})).rejects.toMatchObject({ status: 400 });

    const other = await createClass(db, admin, { name: `${id}-santri` });
    const student = await createStudent(db, admin, { name: 'Nama Awal', classId: other.id, startsOn: '2026-01-01', nis: '' });
    await updateStudent(db, admin, student.id, { active: false, inactiveReason: 'keluar', inactiveOn: '2026-06-01' });
    expect(await updateStudent(db, admin, student.id, { name: 'Nama Baru' })).toMatchObject({ name: 'Nama Baru', active: false });
    expect(await updateStudent(db, admin, student.id, { active: true, classId: other.id, startsOn: '2026-07-01' })).toMatchObject({ name: 'Nama Baru', active: true });
    await expect(updateStudent(db, admin, student.id, {})).rejects.toMatchObject({ status: 400 });
  }, 30000);

  it('deletes only periods not used by any report card and keeps a deletion record', async () => {
    const { id, admin, teacher } = await actors();
    const year = 3000 + Math.floor(Math.random() * 5000);
    const unused = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 2, startsOn: `${year + 1}-01-01`, endsOn: `${year + 1}-06-30` });
    await expect(deletePeriod(db, teacher, unused.id)).rejects.toMatchObject({ status: 403 });
    expect(await deletePeriod(db, admin, unused.id)).toEqual({ id: unused.id, deleted: true });
    expect((await listPeriods(db, admin)).some(row => row.id === unused.id)).toBe(false);
    expect((await db.query('select 1 from academic_period_audit where period_id=$1', [unused.id])).rowCount).toBe(0);
    const record = (await db.query('select category, action, target, before_data from record_deletion_audit where record_id=$1', [unused.id])).rows[0];
    expect(record).toMatchObject({ category: 'periode', action: 'period_deleted', target: `${year}/${year + 1} - Semester 2` });
    expect(record.before_data.period).toMatchObject({ schoolYear: `${year}/${year + 1}`, semester: 2 });
    expect(record.before_data.audit.map((a: { action: string }) => a.action)).toEqual(['created']);
    await expect(deletePeriod(db, admin, unused.id)).rejects.toMatchObject({ status: 404 });

    const used = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-07-01`, endsOn: `${year}-12-31` });
    const cls = await createClass(db, admin, { name: `${id}-periode` });
    const student = await createStudent(db, admin, { name: 'Santri Periode', classId: cls.id, startsOn: `${year}-07-01`, nis: '' });
    await createReportCard(db, admin, { studentId: student.id, periodId: used.id });
    await expect(deletePeriod(db, admin, used.id)).rejects.toMatchObject({ status: 409 });
  }, 30000);
});
