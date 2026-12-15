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
});
