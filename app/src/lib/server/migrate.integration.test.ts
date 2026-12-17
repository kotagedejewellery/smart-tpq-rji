import { spawn } from 'node:child_process';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';

// Same file pattern as scripts/migrate.mjs, so a new migration does not need a test edit.
const migrationCount = readdirSync('migrations').filter(name => /^\d{3}_[a-z0-9_]+\.sql$/.test(name)).length;

function migrate(target: string): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/migrate.mjs', '--target', target], { cwd: process.cwd(), env: process.env, stdio: 'ignore' });
    child.on('error', reject);
    child.on('close', resolve);
  });
}

describe.skipIf(process.env.MIGRATION_TEST_DATABASE !== '1')('migrations on a new isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('checks the target, serializes concurrent runs, and preserves existing records on repeat', async () => {
    const url = new URL(process.env.DATABASE_URL!);
    const target = `${url.hostname}:${url.port || '5432'}/${url.pathname.slice(1)}`;
    expect(await migrate('wrong:5432/wrong')).not.toBe(0);
    expect(await Promise.all([migrate(target), migrate(target)])).toEqual([0, 0]);
    expect((await db.query('select count(*)::int as n from migration_history')).rows[0].n).toBe(migrationCount);
    expect(migrationCount).toBeGreaterThanOrEqual(24);
    const id = randomUUID();
    await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$2,$3,false)', [id, 'Test', `${id}@example.test`]);
    expect(await migrate(target)).toBe(0);
    expect((await db.query('select count(*)::int as n from "user" where id = $1', [id])).rows[0].n).toBe(1);
  }, 30000);

  it('deploy mode previews without changes, applies only new safe migrations, and refuses an out-of-order file', async () => {
    // A database of its own, created and dropped by this test, so the run starts empty.
    const name = `tpq_new_only_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
    await db.query(`create database ${name}`);
    const url = new URL(process.env.DATABASE_URL!);
    url.pathname = `/${name}`;
    const target = `${url.hostname}:${url.port || '5432'}/${name}`;
    const fresh = new Pool({ connectionString: url.toString() });
    try {
      const env = { DATABASE_URL: url.toString() };
      const preview = await run(['--target', target, '--new-only', '--dry-run'], env);
      expect(preview.code).toBe(0);
      expect(preview.out.match(/^Belum diterapkan: /gm)).toHaveLength(migrationCount);
      expect((await fresh.query(`select to_regclass('migration_history') as t, to_regclass('student') as s`)).rows[0]).toEqual({ t: null, s: null });

      expect((await run(['--target', target, '--new-only'], env)).code).toBe(0);
      expect((await fresh.query('select count(*)::int as n from migration_history')).rows[0].n).toBe(migrationCount);
      expect((await run(['--target', target, '--new-only', '--dry-run'], env)).out).toMatch(/Tidak ada migrasi baru\./);

      // An unapplied file numbered before the last applied one is left for a manual, reviewed run.
      const second = (await fresh.query('select name, checksum from migration_history order by name offset 1 limit 1')).rows[0];
      await fresh.query('delete from migration_history where name = $1', [second.name]);
      const refused = await run(['--target', target, '--new-only'], env);
      expect(refused.code).not.toBe(0);
      expect(refused.err).toMatch(new RegExp(`${second.name}.*sebelum migrasi terakhir`));
      expect((await fresh.query('select count(*)::int as n from migration_history')).rows[0].n).toBe(migrationCount - 1);
    } finally {
      await fresh.end();
      await db.query(`drop database ${name}`);
    }
  }, 60000);
});

function run(args: string[], env: Record<string, string>): Promise<{ code: number | null; out: string; err: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/migrate.mjs', ...args], { cwd: process.cwd(), env: { ...process.env, ...env } });
    let out = '', err = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => { err += chunk; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, out, err }));
  });
}
