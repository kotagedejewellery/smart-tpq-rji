import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { auth } from './auth';
import { createAccount, resetAccountPassword, setAccountEnabled } from './accounts';
import { setMailTransport, type Mail } from './email';
import { changeOwnPassword } from './password';

const origin = 'http://localhost:3000';
const password = 'Synthetic-password-2026!';
let address = 0;
// A distinct client address per request keeps Better Auth's per-IP limits out of these checks.
const headers = (extra: Record<string, string> = {}) => ({ 'content-type': 'application/json', origin, 'x-forwarded-for': `10.9.${Math.floor(++address / 250)}.${address % 250 + 1}`, ...extra });
const post = (path: string, body: unknown, extra?: Record<string, string>) =>
  auth.handler(new Request(`${origin}/api/auth${path}`, { method: 'POST', headers: headers(extra), body: JSON.stringify(body) }));
const signIn = (email: string, pass: string) => post('/sign-in/email', { email, password: pass });

function resetAdmin(args: string[], input: string): Promise<{ code: number | null; output: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/reset-admin-password.mjs', ...args], { cwd: process.cwd(), env: process.env, stdio: ['pipe', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', chunk => output += chunk.toString());
    child.stderr.on('data', chunk => output += chunk.toString());
    child.on('error', reject);
    child.on('close', code => resolve({ code, output }));
    child.stdin.end(input);
  });
}

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('password reset on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  const sent: Mail[] = [];
  beforeEach(() => { sent.length = 0; setMailTransport(async mail => { sent.push(mail); }); });
  afterAll(async () => { setMailTransport(null); await db.end(); });

  async function setup() {
    const id = randomUUID(), admin = `${id}-admin`;
    await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [admin, `${admin}@example.test`]);
    await db.query('insert into user_role (user_id, role) values ($1,$2)', [admin, 'admin']);
    const teacher = await createAccount(db, admin, { name: 'Guru Uji', email: `${id}-guru@example.test`, role: 'guru', password });
    const guardian = await createAccount(db, admin, { name: 'Wali Uji', email: `${id}-wali@example.test`, role: 'wali', password });
    return { admin, adminEmail: `${admin}@example.test`, teacher, guardian };
  }
  const tokens = async (userId: string) => (await db.query("select identifier from verification where value=$1 and identifier like 'reset-password:%'", [userId])).rowCount;

  it('emails a single-use link to a teacher, revokes sessions and clears the temporary-password flag', async () => {
    const { teacher } = await setup();
    const oldSession = (await signIn(teacher.email, password)).headers.get('set-cookie')!;
    await db.query('update user_role set must_change_password=true where user_id=$1', [teacher.id]);
    const requested = await post('/request-password-reset', { email: teacher.email, redirectTo: '/atur-ulang-kata-sandi' });
    expect(requested.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe(teacher.email);
    expect(sent[0].text).toContain('berlaku 1 jam');
    const link = sent[0].text.match(/https?:\/\/\S+\/reset-password\/\S+/)![0];
    const opened = await auth.handler(new Request(link, { headers: headers() }));
    const location = new URL(opened.headers.get('location')!, origin);
    expect(location.pathname).toBe('/atur-ulang-kata-sandi');
    const token = location.searchParams.get('token')!;
    expect(token).toBeTruthy();

    expect((await post('/reset-password', { newPassword: 'short7!', token })).status).toBe(400);
    const reset = await post('/reset-password', { newPassword: 'Baru2026', token });
    expect(reset.status).toBe(200);
    expect(await auth.api.getSession({ headers: new Headers({ cookie: oldSession }) })).toBeNull();
    expect((await signIn(teacher.email, password)).ok).toBe(false);
    expect((await signIn(teacher.email, 'Baru2026')).status).toBe(200);
    expect((await db.query('select must_change_password from user_role where user_id=$1', [teacher.id])).rows[0].must_change_password).toBe(false);
    expect((await db.query("select method from password_change_audit where user_id=$1", [teacher.id])).rows).toEqual([{ method: 'email' }]);

    const reused = await post('/reset-password', { newPassword: 'Another-new-password-2026!', token });
    expect(reused.status).toBe(400);
    expect((await reused.json()).code).toBe('INVALID_TOKEN');
    const reopened = await auth.handler(new Request(link, { headers: headers() }));
    expect(new URL(reopened.headers.get('location')!, origin).searchParams.get('error')).toBe('INVALID_TOKEN');
  }, 30000);

  it('answers every address the same but mails only enabled teachers and guardians, at most every two minutes', async () => {
    const { admin, adminEmail, teacher, guardian } = await setup();
    const ask = (email: string) => post('/request-password-reset', { email, redirectTo: '/atur-ulang-kata-sandi' });
    const bodies = [];
    for (const email of [`${randomUUID()}@example.test`, adminEmail]) {
      const response = await ask(email);
      expect(response.status).toBe(200);
      bodies.push(await response.json());
    }
    expect(sent).toHaveLength(0);
    expect(await tokens(admin)).toBe(0);

    await setAccountEnabled(db, admin, teacher.id, { enabled: false });
    expect((await ask(teacher.email)).status).toBe(200);
    expect(sent).toHaveLength(0);

    const first = await ask(guardian.email);
    bodies.push(await first.json());
    expect(sent.map(mail => mail.to)).toEqual([guardian.email]);
    expect((await ask(guardian.email)).status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(await tokens(guardian.id)).toBe(1);
    expect(new Set(bodies.map(body => JSON.stringify(body))).size).toBe(1);

    // Disabling the account withdraws a link that was already sent.
    await setAccountEnabled(db, admin, guardian.id, { enabled: false });
    expect(await tokens(guardian.id)).toBe(0);
  }, 30000);

  it('rejects an expired link', async () => {
    const { guardian } = await setup();
    await post('/request-password-reset', { email: guardian.email, redirectTo: '/atur-ulang-kata-sandi' });
    const token = sent[0].text.match(/reset-password\/([^?\s]+)/)![1];
    await db.query(`update verification set "expiresAt"=now()-interval '1 second' where identifier=$1`, [`reset-password:${token}`]);
    const expired = await post('/reset-password', { newPassword: 'Emailed-new-password-2026!', token });
    expect(expired.status).toBe(400);
    expect((await signIn(guardian.email, password)).status).toBe(200);
  }, 30000);

  it('marks an admin-set password as temporary until the owner replaces it with a different one', async () => {
    const { admin, teacher } = await setup();
    await post('/request-password-reset', { email: teacher.email, redirectTo: '/atur-ulang-kata-sandi' });
    expect(await tokens(teacher.id)).toBe(1);
    await expect(resetAccountPassword(db, admin, teacher.id, { password: 'Pendek7' })).rejects.toMatchObject({ status: 400 });
    await resetAccountPassword(db, admin, teacher.id, { password: 'Temporary-password-2026!' });
    expect(await tokens(teacher.id)).toBe(0);
    expect((await db.query('select must_change_password from user_role where user_id=$1', [teacher.id])).rows[0].must_change_password).toBe(true);
    const cookie = (await signIn(teacher.email, 'Temporary-password-2026!')).headers.get('set-cookie')!;
    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    await expect(changeOwnPassword(db, teacher.id, session!.session.id, { currentPassword: 'Temporary-password-2026!', newPassword: 'Temporary-password-2026!' }))
      .rejects.toMatchObject({ status: 400, message: 'Kata sandi baru harus berbeda dari kata sandi sementara.' });
    await expect(changeOwnPassword(db, teacher.id, session!.session.id, { currentPassword: 'Temporary-password-2026!', newPassword: 'Pendek7' })).rejects.toMatchObject({ status: 400 });
    await changeOwnPassword(db, teacher.id, session!.session.id, { currentPassword: 'Temporary-password-2026!', newPassword: 'Sendiri8' });
    expect((await db.query('select must_change_password from user_role where user_id=$1', [teacher.id])).rows[0].must_change_password).toBe(false);
  }, 30000);

  it('lets the server script reset only an admin password on the verified target', async () => {
    const { admin, adminEmail, teacher } = await setup();
    await db.query('insert into "account" (id,"accountId","providerId","userId",password,"updatedAt") values ($1,$2,$3,$2,$4,now())', [randomUUID(), admin, 'credential', 'unused-hash']);
    const url = new URL(process.env.DATABASE_URL!);
    const target = `${url.hostname}:${url.port || '5432'}/${url.pathname.slice(1)}`;
    const next = 'Admin888';
    expect((await resetAdmin(['--target', 'wrong:1/db', adminEmail], `${next}\n${next}\n`)).code).not.toBe(0);
    expect((await resetAdmin(['--target', target, adminEmail], `${next}\nmismatch-password-2026\n`)).code).not.toBe(0);
    expect((await resetAdmin(['--target', target, adminEmail], 'Admin77\nAdmin77\n')).code).not.toBe(0);
    const refused = await resetAdmin(['--target', target, teacher.email], `${next}\n${next}\n`);
    expect(refused.code).not.toBe(0);
    expect(refused.output).toContain('akun admin dengan email tersebut tidak ditemukan');
    const done = await resetAdmin(['--target', target, adminEmail.toUpperCase()], `${next}\n${next}\n`);
    expect(done.code).toBe(0);
    expect(done.output).not.toContain(next);
    expect((await signIn(adminEmail, next)).status).toBe(200);
    expect((await signIn(teacher.email, next)).ok).toBe(false);
    expect((await db.query('select method from password_change_audit where user_id=$1', [admin])).rows).toEqual([{ method: 'server' }]);
  }, 60000);
});
