import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { listStudents } from './students';

const enabled = process.env.MASTER_TEST_DATABASE === '1';
describe.skipIf(!enabled)('student access on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  it('only returns assigned students to teachers and linked children to guardians', async () => {
    const id = randomUUID();
    const [admin, teacher, guardian, noRole] = ['admin', 'guru', 'wali', 'none'].map((role) => `${id}-${role}`);
    for (const user of [admin, teacher, guardian, noRole]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1, $1, $2, false)', [user, `${user}@example.test`]);
    }
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into user_role (user_id, role) values ($1, $2)', [user, role]);
    }
    for (const suffix of ['1', '2']) {
      await db.query('insert into school_class (id, name) values ($1, $1)', [`${id}-class-${suffix}`]);
      await db.query('insert into student (id, nis, name) values ($1, $1, $1)', [`${id}-student-${suffix}`]);
      await db.query('insert into class_enrollment (student_id, class_id, starts_on) values ($1, $2, $3)', [`${id}-student-${suffix}`, `${id}-class-${suffix}`, '2020-01-01']);
    }
    await db.query('insert into teacher_class values ($1, $2)', [teacher, `${id}-class-1`]);
    await db.query('insert into guardian_student values ($1, $2)', [guardian, `${id}-student-2`]);
    expect((await listStudents(db, admin)).map((s) => s.id)).toEqual(expect.arrayContaining([`${id}-student-1`, `${id}-student-2`]));
    expect((await listStudents(db, teacher)).map((s) => s.id)).toEqual([`${id}-student-1`]);
    expect((await listStudents(db, guardian)).map((s) => s.id)).toEqual([`${id}-student-2`]);
    expect(await listStudents(db, noRole)).toEqual([]);
  });
});
