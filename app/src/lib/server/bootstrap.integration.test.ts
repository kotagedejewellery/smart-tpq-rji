import { spawn } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { auth } from './auth';

function bootstrap(email: string, password: string, confirmation: string): Promise<{ code: number | null; output: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/bootstrap-admin.mjs', 'Admin Test', email], { cwd: process.cwd(), env: process.env, stdio: ['pipe', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', chunk => output += chunk.toString());
    child.stderr.on('data', chunk => output += chunk.toString());
    child.on('error', reject);
    child.on('close', code => resolve({ code, output }));
    child.stdin.end(`${password}\n${confirmation}\n`);
  });
}

describe.skipIf(process.env.BOOTSTRAP_TEST_DATABASE !== '1')('bootstrap on an empty isolated database', () => {
  it('rejects mismatched passwords, atomically creates only one admin and permits login', async () => {
    const pass = 'Synthetic-admin-password-2026!';
    const rejected = await bootstrap('invalid@example.test', pass, 'different');
    expect(rejected.code).not.toBe(0);
    const results = await Promise.all([bootstrap('one@example.test', pass, pass), bootstrap('two@example.test', pass, pass)]);
    expect(results.filter(result => result.code === 0)).toHaveLength(1);
    expect(results.every(result => !result.output.includes(pass))).toBe(true);
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      const users = await pool.query('select u.email, r.role from "user" u join user_role r on r.user_id = u.id');
      expect(users.rows).toHaveLength(1);
      expect(users.rows[0].role).toBe('admin');
      const response = await auth.handler(new Request('http://localhost:3000/api/auth/sign-in/email', {
        method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: users.rows[0].email, password: pass })
      }));
      expect(response.status).toBe(200);
      const again = await bootstrap('three@example.test', pass, pass);
      expect(again.code).not.toBe(0);
      expect((await pool.query('select count(*)::int as n from "user"')).rows[0].n).toBe(1);
    } finally { await pool.end(); }
  }, 30000);
});
