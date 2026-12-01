import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { auth } from './auth';
import { createAccount } from './accounts';
import { changeOwnPassword } from './password';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('password changes on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('limits failed attempts, changes password, and expires other sessions', async () => {
    const id = randomUUID(), admin = `${id}-admin`, password = 'Synthetic-password-2026!';
    await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [admin, `${admin}@example.test`]);
    await db.query('insert into user_role (user_id, role) values ($1,$2)', [admin, 'admin']);
    const teacher = await createAccount(db, admin, { name: 'Test', email: `${id}-teacher@example.test`, role: 'guru', password });
    async function login(pass: string) {
      return auth.handler(new Request('http://localhost:3000/api/auth/sign-in/email', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' }, body: JSON.stringify({ email: teacher.email, password: pass }) }));
    }
    const first = await login(password), second = await login(password);
    const cookie1 = first.headers.get('set-cookie')!, cookie2 = second.headers.get('set-cookie')!;
    const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie1 }) });
    expect(session).not.toBeNull();
    for (let i = 0; i < 5; i++) await expect(changeOwnPassword(db, teacher.id, session!.session.id, { currentPassword: 'wrong', newPassword: 'New-synthetic-password-2026!' })).rejects.toMatchObject({ status: 400 });
    await expect(changeOwnPassword(db, teacher.id, session!.session.id, { currentPassword: password, newPassword: 'New-synthetic-password-2026!' })).rejects.toMatchObject({ status: 429 });
    await db.query("update password_change_attempt set window_started=now()-interval '2 minutes' where user_id=$1", [teacher.id]);
    await changeOwnPassword(db, teacher.id, session!.session.id, { currentPassword: password, newPassword: 'New-synthetic-password-2026!' });
    expect(await auth.api.getSession({ headers: new Headers({ cookie: cookie1 }) })).not.toBeNull();
    expect(await auth.api.getSession({ headers: new Headers({ cookie: cookie2 }) })).toBeNull();
    expect((await login(password)).ok).toBe(false);
    expect((await login('New-synthetic-password-2026!')).status).toBe(200);
    expect((await db.query('select count(*)::int as n from password_change_audit where user_id=$1', [teacher.id])).rows[0].n).toBe(1);
  }, 30000);
});
