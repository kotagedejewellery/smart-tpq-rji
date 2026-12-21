import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent, deleteClass, importStudents, listClasses, transferStudent, updateClass } from './master';
import { linkAccess, unlinkAccess } from './accounts';
import { createLesson } from './lessons';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('class edit, deactivate and delete on an isolated database', () => {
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
  const audit = (classId: string) => db.query('select action, before_data, after_data from class_audit where class_id=$1 order by created_at, id', [classId]);

  it('renames a class for admins only, rejects duplicate names and audits the change', async () => {
    const { id, admin, teacher } = await actors();
    const cls = await createClass(db, admin, { name: `${id}-A` });
    await createClass(db, admin, { name: `${id}-B` });
    await expect(updateClass(db, teacher, cls.id, { name: `${id}-X`, active: true })).rejects.toMatchObject({ status: 403 });
    await expect(updateClass(db, admin, cls.id, { name: `${id}-B`, active: true })).rejects.toMatchObject({ status: 409 });
    await expect(updateClass(db, admin, randomUUID(), { name: `${id}-Y`, active: true })).rejects.toMatchObject({ status: 404 });
    await expect(updateClass(db, admin, cls.id, { name: `${id}-C`, active: 'yes' })).rejects.toMatchObject({ status: 400 });
    expect(await updateClass(db, admin, cls.id, { name: ` ${id}-C `, active: true })).toMatchObject({ id: cls.id, name: `${id}-C`, active: true });
    expect((await listClasses(db, admin)).find(row => row.id === cls.id)).toMatchObject({ name: `${id}-C`, active: true });
    expect((await audit(cls.id)).rows).toEqual([{ action: 'class_updated', before_data: { name: `${id}-A`, active: true, cohortId: null, jilid: null, homeroomTeacherId: null }, after_data: { name: `${id}-C`, active: true, cohortId: null, jilid: null, homeroomTeacherId: null } }]);
  }, 30000);

  it('deactivates only classes without current students and blocks new placements, assignments and lessons', async () => {
    const { id, admin, teacher } = await actors();
    const closing = await createClass(db, admin, { name: `${id}-closing` });
    const target = await createClass(db, admin, { name: `${id}-target` });
    await linkAccess(db, admin, { userId: teacher, targetId: closing.id, role: 'guru' });
    const student = await createStudent(db, admin, { name: 'Santri Uji', classId: closing.id, startsOn: '2026-01-01', nis: '' });
    await expect(updateClass(db, admin, closing.id, { name: closing.name, active: false })).rejects.toMatchObject({ status: 409 });
    await transferStudent(db, admin, student.id, { classId: target.id, startsOn: '2026-03-01' });
    expect(await updateClass(db, admin, closing.id, { name: closing.name, active: false })).toMatchObject({ active: false });
    expect((await listClasses(db, teacher)).find(row => row.id === closing.id)).toMatchObject({ active: false });
    await expect(createStudent(db, admin, { name: 'Baru', classId: closing.id, startsOn: '2026-04-01', nis: '' })).rejects.toMatchObject({ status: 409 });
    await expect(importStudents(db, admin, { csv: `NIS,Nama,Kelas\n${id}-1,Impor,${closing.name}`, startsOn: '2026-04-01', confirmed: true })).rejects.toMatchObject({ status: 409 });
    await expect(transferStudent(db, admin, student.id, { classId: closing.id, startsOn: '2026-05-01' })).rejects.toMatchObject({ status: 409 });
    const other = (await actors()).teacher;
    await expect(linkAccess(db, admin, { userId: other, targetId: closing.id, role: 'guru' })).rejects.toMatchObject({ status: 409 });
    await expect(createLesson(db, teacher, { classId: closing.id, date: '2026-02-10', number: 1 }, '9999-12-31')).rejects.toMatchObject({ status: 409 });
    expect(await updateClass(db, admin, closing.id, { name: closing.name, active: true })).toMatchObject({ active: true });
    await expect(createLesson(db, teacher, { classId: closing.id, date: '2026-02-10', number: 1 }, '9999-12-31')).resolves.toMatchObject({ state: 'draft' });
    expect((await audit(closing.id)).rows.map(row => row.action)).toEqual(['class_deactivated', 'class_activated']);
  }, 30000);

  it('deletes only never-used classes, keeps the audit and leaves used classes intact', async () => {
    const { id, admin, teacher } = await actors();
    const unused = await createClass(db, admin, { name: `${id}-typo` });
    await expect(deleteClass(db, teacher, unused.id)).rejects.toMatchObject({ status: 403 });
    expect(await deleteClass(db, admin, unused.id)).toEqual({ id: unused.id, deleted: true });
    expect((await listClasses(db, admin)).some(row => row.id === unused.id)).toBe(false);
    expect((await audit(unused.id)).rows).toEqual([{ action: 'class_deleted', before_data: { name: `${id}-typo`, active: true }, after_data: null }]);
    await expect(deleteClass(db, admin, unused.id)).rejects.toMatchObject({ status: 404 });

    const used = await createClass(db, admin, { name: `${id}-used` });
    await createStudent(db, admin, { name: 'Santri', classId: used.id, startsOn: '2026-01-01', nis: '' });
    await expect(deleteClass(db, admin, used.id)).rejects.toMatchObject({ status: 409 });

    const traced = await createClass(db, admin, { name: `${id}-traced` });
    await linkAccess(db, admin, { userId: teacher, targetId: traced.id, role: 'guru' });
    await unlinkAccess(db, admin, { userId: teacher, targetId: traced.id, role: 'guru' });
    await expect(deleteClass(db, admin, traced.id)).rejects.toMatchObject({ status: 409 });
    expect((await listClasses(db, admin)).filter(row => [used.id, traced.id].includes(row.id))).toHaveLength(2);
  }, 30000);
});
