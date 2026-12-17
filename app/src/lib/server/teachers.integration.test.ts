import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass } from './master';
import { createCohort } from './cohorts';
import { createTeacher, getTeacherProfile, listTeachers, setTeacherClasses, teacherHistory, updateTeacherProfile } from './teachers';

const emptyProfile = { gender: '', birthPlace: '', birthDate: '', phone: '', address: '', education: '', startedOn: '' };

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('teacher management on an isolated database', () => {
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

  it('creates a teacher account with the classes they teach in one step, for admins only', async () => {
    const { id, admin, teacher } = await actors();
    const cohort = await createCohort(db, admin, { name: `${id} Angkatan 4` });
    const a = await createClass(db, admin, { name: `${id}-4A`, cohortId: cohort.id }), b = await createClass(db, admin, { name: `${id}-4B`, cohortId: cohort.id });
    const input = { name: 'Ustadzah Neneng', email: `${id}-neneng@example.test`, password: 'rahasia-123', classIds: [a.id, b.id] };
    await expect(createTeacher(db, teacher, input)).rejects.toMatchObject({ status: 403 });
    await expect(createTeacher(db, admin, { ...input, classIds: ['missing'] })).rejects.toMatchObject({ status: 400 });
    expect((await db.query('select 1 from "user" where email = $1', [input.email])).rowCount).toBe(0);

    const created = await createTeacher(db, admin, input);
    expect(created).toMatchObject({ name: 'Ustadzah Neneng', email: input.email });
    const listed = (await listTeachers(db, admin)).find(row => row.id === created.id);
    expect(listed).toMatchObject({ enabled: true, gender: null, phone: null, classes: [
      { id: a.id, name: `${id}-4A`, cohortName: `${id} Angkatan 4` }, { id: b.id, name: `${id}-4B`, cohortName: `${id} Angkatan 4` }] });
    expect((await listTeachers(db, admin)).some(row => row.id === admin)).toBe(false);
    await expect(listTeachers(db, teacher)).rejects.toMatchObject({ status: 403 });
    const audit = await db.query(`select action from access_audit where target_user_id = $1 order by action`, [created.id]);
    expect(audit.rows.map(row => row.action)).toEqual(['account_created', 'teacher_assigned', 'teacher_assigned']);
  });

  it('replaces the classes a teacher teaches and audits each assignment change', async () => {
    const { id, admin, teacher, guardian } = await actors();
    const a = await createClass(db, admin, { name: `${id}-1A` }), b = await createClass(db, admin, { name: `${id}-1B` }), c = await createClass(db, admin, { name: `${id}-1C` });
    await setTeacherClasses(db, admin, teacher, { classIds: [a.id, b.id] });
    const result = await setTeacherClasses(db, admin, teacher, { classIds: [b.id, c.id] });
    expect(result.classes.map((row: { id: string }) => row.id).sort()).toEqual([b.id, c.id].sort());
    const audit = await db.query(`select action, target_id from access_audit where target_user_id = $1 order by created_at, action`, [teacher]);
    expect(audit.rows.filter(row => row.action === 'teacher_unassigned').map(row => row.target_id)).toEqual([a.id]);
    expect(audit.rows.filter(row => row.action === 'teacher_assigned')).toHaveLength(3);
    const history = await teacherHistory(db, admin, teacher);
    expect(history.filter(row => row.action === 'teacher_unassigned').map(row => row.detail)).toEqual([`${id}-1A`]);
    expect(history.every(row => row.actorName === admin)).toBe(true);
    await expect(teacherHistory(db, teacher, teacher)).rejects.toMatchObject({ status: 403 });
    await expect(setTeacherClasses(db, teacher, teacher, { classIds: [] })).rejects.toMatchObject({ status: 403 });
    await expect(setTeacherClasses(db, admin, guardian, { classIds: [a.id] })).rejects.toMatchObject({ status: 404 });
    await expect(setTeacherClasses(db, admin, teacher, { classIds: 'x' })).rejects.toMatchObject({ status: 400 });
    // An inactive class keeps its existing teacher but cannot receive a new one.
    await db.query('update school_class set active = false where id = $1', [c.id]);
    expect((await setTeacherClasses(db, admin, teacher, { classIds: [b.id, c.id] })).classes).toHaveLength(2);
    await expect(setTeacherClasses(db, admin, `${id}-other`, { classIds: [c.id] })).rejects.toMatchObject({ status: 409 });
  });

  it('lets a teacher complete their own data and admins correct it, with version checks and field-name audit', async () => {
    const { id, admin, teacher, other, guardian } = await actors();
    const empty = await getTeacherProfile(db, teacher, teacher);
    expect(empty).toMatchObject({ teacherId: teacher, name: teacher, version: 0, values: { gender: null, phone: null } });
    await expect(getTeacherProfile(db, other, teacher)).rejects.toMatchObject({ status: 404 });
    await expect(getTeacherProfile(db, guardian, guardian)).rejects.toMatchObject({ status: 404 });
    await expect(getTeacherProfile(db, admin, guardian)).rejects.toMatchObject({ status: 404 });

    const saved = await updateTeacherProfile(db, teacher, teacher, { ...emptyProfile, version: 0, gender: 'P', phone: '0812 3456 789', education: 'S1 PAI', startedOn: '2020-07-13' });
    expect(saved).toMatchObject({ version: 1, values: { gender: 'P', phone: '0812 3456 789', education: 'S1 PAI', startedOn: '2020-07-13', address: null } });
    await expect(updateTeacherProfile(db, admin, teacher, { ...emptyProfile, version: 0 })).rejects.toMatchObject({ status: 409 });
    await expect(updateTeacherProfile(db, teacher, teacher, { ...emptyProfile, version: 1, phone: 'abc' })).rejects.toMatchObject({ status: 400 });
    await expect(updateTeacherProfile(db, teacher, teacher, { version: 1, gender: 'L' })).rejects.toMatchObject({ status: 400 });
    await expect(updateTeacherProfile(db, other, teacher, { ...emptyProfile, version: 1 })).rejects.toMatchObject({ status: 404 });

    const corrected = await updateTeacherProfile(db, admin, teacher, { ...saved.values, version: 1, address: `${id} Kotagede` });
    expect(corrected).toMatchObject({ version: 2, values: { gender: 'P', address: `${id} Kotagede` } });
    expect((await listTeachers(db, admin)).find(row => row.id === teacher)).toMatchObject({ gender: 'P', phone: '0812 3456 789' });
    const audit = await db.query('select actor_id, fields from teacher_profile_audit where teacher_id = $1 order by created_at', [teacher]);
    expect(audit.rows).toEqual([
      { actor_id: teacher, fields: ['Jenis kelamin', 'No. HP/WA', 'Pendidikan terakhir', 'Mulai mengajar'] },
      { actor_id: admin, fields: ['Alamat'] }
    ]);
  });
});
