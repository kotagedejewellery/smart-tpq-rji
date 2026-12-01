import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createPeriod, updatePeriod } from './periods';

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('academic periods on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('restricts changes to admin and rejects overlapping semesters', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000, schoolYear = `${year}/${year + 1}`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const input = { schoolYear, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-06-30` };
    await expect(createPeriod(db, teacher, input)).rejects.toMatchObject({ status: 403 });
    const first = await createPeriod(db, admin, input);
    await expect(createPeriod(db, admin, { ...input, semester: 2, startsOn: `${year}-06-30`, endsOn: `${year}-12-31` })).rejects.toMatchObject({ status: 409 });
    await createPeriod(db, admin, { ...input, semester: 2, startsOn: `${year}-07-01`, endsOn: `${year}-12-31` });
    expect((await updatePeriod(db, admin, first.id, { ...input, endsOn: `${year}-06-29` })).endsOn).toBe(`${year}-06-29`);
  });
});
