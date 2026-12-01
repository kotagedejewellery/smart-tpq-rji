import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent, importStudents, listClasses, MasterError, transferStudent, updateStudent } from './master';
import { listStudents } from './students';
import { createLesson, getLesson } from './lessons';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('master data on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('issues a temporary identifier and replaces it with a unique official NIS without changing historical records', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const student = await createStudent(db, admin, { name: 'Santri Uji', classId: cls.id, startsOn: '2026-01-01', nis: '' });
    expect(student.nisTemporary).toBe(true);
    expect(student.nis).toMatch(/^ID-SEMENTARA-/);
    expect((await listStudents(db, admin)).find(row => row.id === student.id)).toMatchObject({ nis: student.nis, nisTemporary: true });
    const lesson = await createLesson(db, admin, { classId: cls.id, date: '2026-07-01', number: 1 });
    const update = { name: 'Santri Uji', active: true, nis: `RESMI-${id}` };
    await expect(updateStudent(db, teacher, student.id, update)).rejects.toMatchObject({ status: 403 });
    await updateStudent(db, admin, student.id, update);
    expect((await listStudents(db, admin)).find(row => row.id === student.id)).toMatchObject({ nis: update.nis, nisTemporary: false });
    await expect(createStudent(db, admin, { name: 'Duplikat', classId: cls.id, startsOn: '2026-01-01', nis: update.nis.toLowerCase() })).rejects.toMatchObject({ status: 409 });
    expect((await getLesson(db, admin, lesson.id)).entries[0].nis).toBe(student.nis);
    await expect(updateStudent(db, admin, student.id, { ...update, nis: 'NEW-NIS' })).rejects.toMatchObject({ status: 400 });
    expect((await db.query('select before_data, after_data from student_audit where student_id=$1 and action=$2', [student.id, 'student_updated'])).rows[0]).toMatchObject({ before_data: { nis: student.nis, nisTemporary: true }, after_data: { nis: update.nis, nisTemporary: false } });
    const second = await createStudent(db, admin, { name: 'Santri Lain', classId: cls.id, startsOn: '2026-01-01', nis: '' });
    await expect(updateStudent(db, admin, second.id, update)).rejects.toMatchObject({ status: 409 });
    await expect(updateStudent(db, admin, second.id, { ...update, nis: update.nis.toLowerCase() })).rejects.toMatchObject({ status: 409 });
  }, 30000);
  it('imports only verified rows atomically and rejects unauthorized or duplicate imports', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1, $1, $2, false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1, $2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const csv = `NIS,Nama,Kelas\n${id}-1,First,${cls.name}\n${id}-2,Second,${cls.name}`;
    const input = { csv, startsOn: '2026-01-01', confirmed: true };
    await expect(importStudents(db, teacher, input)).rejects.toMatchObject({ status: 403 });
    await expect(importStudents(db, admin, { ...input, confirmed: false })).rejects.toMatchObject({ status: 400 });
    await expect(importStudents(db, admin, { ...input, csv: csv.replace(cls.name, 'Missing') })).rejects.toMatchObject({ status: 400 });
    expect((await db.query('select count(*)::int as n from student where nis = any($1)', [[`${id}-1`, `${id}-2`]])).rows[0].n).toBe(0);
    expect(await importStudents(db, admin, input)).toEqual({ imported: 2 });
    await expect(importStudents(db, admin, input)).rejects.toMatchObject({ status: 409 });
    expect((await db.query(`select count(*)::int as n from student_audit where actor_id = $1 and action = 'student_imported'`, [admin])).rows[0].n).toBe(2);
  });
  it('imports rows without NIS with distinct temporary identifiers', async () => {
    const id = randomUUID(), admin = `${id}-admin`;
    await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [admin, `${admin}@example.test`]);
    await db.query('insert into user_role (user_id,role) values ($1,$2)', [admin, 'admin']);
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const input = { csv: `NIS,Nama,Kelas\n,First,${cls.name}\n,Second,${cls.name}`, startsOn: '2020-01-01', confirmed: true };
    expect(await importStudents(db, admin, input)).toEqual({ imported: 2 });
    await expect(importStudents(db, admin, input)).rejects.toMatchObject({ status: 409 });
    const students = (await listStudents(db, admin)).filter(row => row.classId === cls.id);
    expect(students).toHaveLength(2);
    expect(students.every(row => row.nisTemporary && row.nis.startsWith('ID-SEMENTARA-'))).toBe(true);
    expect(new Set(students.map(row => row.nis)).size).toBe(2);
  });
  it('restricts mutations to admin, persists initial placement, and rejects duplicates', async () => {
    const id = randomUUID();
    const admin = `${id}-admin`, teacher = `${id}-teacher`, guardian = `${id}-guardian`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1, $1, $2, false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1, $2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    await expect(createClass(db, guardian, { name: `${id}-blocked` })).rejects.toMatchObject({ status: 403 });
    await expect(createStudent(db, teacher, { nis: '1', name: 'Test', classId: cls.id, startsOn: '2026-01-01' })).rejects.toMatchObject({ status: 403 });
    await expect(createStudent(db, admin, { nis: id, name: 'Test', classId: 'missing', startsOn: '2026-01-01' })).rejects.toMatchObject({ status: 400 });
    await expect(createStudent(db, admin, { nis: id, name: 'Test', classId: cls.id, startsOn: '2026-02-30' })).rejects.toBeInstanceOf(MasterError);
    const student = await createStudent(db, admin, { nis: id, name: 'Test', classId: cls.id, startsOn: '2020-01-01' });
    await expect(createStudent(db, admin, { nis: id, name: 'Other', classId: cls.id, startsOn: '2020-01-01' })).rejects.toMatchObject({ status: 409 });
    await db.query('insert into teacher_class values ($1, $2)', [teacher, cls.id]);
    expect((await listClasses(db, teacher)).map(c => c.id)).toEqual([cls.id]);
    expect(await listClasses(db, guardian)).toEqual([]);
    expect((await listStudents(db, teacher)).map(s => s.id)).toEqual([student.id]);
    const saved = await db.query('select count(*)::int as n from student where nis = $1', [id]);
    expect(saved.rows[0].n).toBe(1);
  });
  it('preserves class history and prevents overlapping transfers', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1, $1, $2, false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1, $2)', [user, role]);
    }
    const oldClass = await createClass(db, admin, { name: `${id}-old` });
    const newClass = await createClass(db, admin, { name: `${id}-new` });
    const child = await createStudent(db, admin, { name: 'Synthetic', nis: id, classId: oldClass.id, startsOn: '2020-01-01' });
    await expect(transferStudent(db, teacher, child.id, { classId: newClass.id, startsOn: '2024-01-01' })).rejects.toMatchObject({ status: 403 });
    await transferStudent(db, admin, child.id, { classId: newClass.id, startsOn: '2024-01-01' });
    const history = await db.query('select class_id, starts_on::text, ends_on::text from class_enrollment where student_id = $1 order by starts_on', [child.id]);
    expect(history.rows).toEqual([{ class_id: oldClass.id, starts_on: '2020-01-01', ends_on: '2023-12-31' }, { class_id: newClass.id, starts_on: '2024-01-01', ends_on: null }]);
    await expect(db.query('insert into class_enrollment (student_id, class_id, starts_on) values ($1,$2,$3)', [child.id, oldClass.id, '2024-02-01'])).rejects.toMatchObject({ code: '23P01' });
    await expect(transferStudent(db, admin, child.id, { classId: oldClass.id, startsOn: '2024-01-01' })).rejects.toMatchObject({ status: 400 });
    await expect(updateStudent(db, teacher, child.id, { name: 'Forbidden', active: false })).rejects.toMatchObject({ status: 403 });
    await updateStudent(db, admin, child.id, { name: 'Updated', active: false });
    expect((await db.query('select name, active from student where id = $1', [child.id])).rows[0]).toEqual({ name: 'Updated', active: false });
    expect((await db.query('select action from student_audit where student_id = $1 order by action', [child.id])).rows.map(row => row.action)).toEqual(['class_transferred', 'student_updated']);
  });
});
