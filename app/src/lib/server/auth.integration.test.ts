import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { Pool } from 'pg';
import { auth } from './auth';

const enabled = process.env.AUTH_TEST_DATABASE === '1';
describe.skipIf(!enabled)('authentication integration (isolated test database)', () => {
  it('rejects public signup, signs in an existing user, and creates a session', async () => {
    const email = `${randomUUID()}@example.test`;
    const password = 'Synthetic-password-2026!';
    const origin = 'http://localhost:3000';
    const register = new Request(`${origin}/api/auth/sign-up/email`, {
      method: 'POST', headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({ name: 'Test', email, password })
    });
    const rejected = await auth.handler(register);
    expect(rejected.ok).toBe(false);
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      const id = randomUUID(), hash = await hashPassword(password);
      await pool.query('insert into "user" (id,name,email,"emailVerified") values ($1,$2,$3,false)', [id, 'Test', email]);
      await pool.query('insert into user_role (user_id,role) values ($1,$2)', [id, 'guru']);
      await pool.query('insert into "account" (id,"accountId","providerId","userId",password,"updatedAt") values ($1,$2,$3,$2,$4,now())', [randomUUID(), id, 'credential', hash]);
      const invalid = await auth.handler(new Request(`${origin}/api/auth/sign-in/email`, {
        method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify({ email, password: 'wrong-password' })
      }));
      expect(invalid.ok).toBe(false);
      const login = await auth.handler(new Request(`${origin}/api/auth/sign-in/email`, {
        method: 'POST', headers: { 'content-type': 'application/json', origin }, body: JSON.stringify({ email, password })
      }));
      expect(login.status).toBe(200);
      const cookie = login.headers.get('set-cookie');
      expect(cookie).toBeTruthy();
      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie! }) });
      expect(session?.user.email).toBe(email);
      const logout = await auth.handler(new Request(`${origin}/api/auth/sign-out`, {
        method: 'POST', headers: { origin, cookie: cookie! }
      }));
      expect(logout.ok).toBe(true);
      expect(await auth.api.getSession({ headers: new Headers({ cookie: cookie! }) })).toBeNull();
    } finally { await pool.end(); }
  });
});
