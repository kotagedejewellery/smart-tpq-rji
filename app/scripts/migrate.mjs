import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const targetIndex = process.argv.indexOf('--target');
const expected = targetIndex >= 0 ? process.argv[targetIndex + 1] : '';
let connection;
try { connection = new URL(process.env.DATABASE_URL ?? ''); } catch { /* validated below */ }
if (!connection || !['postgres:', 'postgresql:'].includes(connection.protocol)) {
  console.error('Tetapkan DATABASE_URL PostgreSQL yang sudah diverifikasi.'); process.exit(1);
}
const database = decodeURIComponent(connection.pathname.slice(1));
const actual = `${connection.hostname}:${connection.port || '5432'}/${database}`;
if (!database || expected !== actual) {
  console.error(`Verifikasi target, lalu jalankan: node scripts/migrate.mjs --target ${actual}`); process.exit(1);
}
const directory = fileURLToPath(new URL('../migrations/', import.meta.url));
const names = (await readdir(directory)).filter(name => /^\d{3}_[a-z0-9_]+\.sql$/.test(name)).sort();
const files = await Promise.all(names.map(async name => {
  const sql = await readFile(path.join(directory, name), 'utf8');
  return { name, sql, checksum: createHash('sha256').update(sql).digest('hex') };
}));
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
let client, current = '';
try {
  client = await pool.connect();
  const result = await client.query('select current_database() as name');
  if (result.rows[0].name !== database) throw new Error('Target database tidak cocok.');
  await client.query("select pg_advisory_lock(hashtext('rji-migrations'))");
  await client.query('create table if not exists migration_history (name text primary key, checksum text not null, applied_at timestamptz not null default current_timestamp)');
  const applied = await client.query('select name, checksum from migration_history');
  for (const row of applied.rows) {
    const file = files.find(item => item.name === row.name);
    if (!file || file.checksum !== row.checksum) throw new Error(`Migrasi ${row.name} hilang atau berubah; tidak ada migrasi baru dijalankan.`);
  }
  for (const file of files.filter(item => !applied.rows.some(row => row.name === item.name))) {
    current = file.name;
    await client.query('begin');
    try {
      await client.query(file.sql);
      await client.query('insert into migration_history (name, checksum) values ($1,$2)', [file.name, file.checksum]);
      await client.query('commit');
    } catch (err) { await client.query('rollback'); throw err; }
    console.log(`Diterapkan: ${file.name}`);
  }
  console.log('Pemeriksaan migrasi selesai.');
} catch (err) {
  if (err instanceof Error && (err.message.startsWith('Migrasi ') || err.message === 'Target database tidak cocok.')) console.error(err.message);
  else console.error(`Migrasi ${current || 'database'} gagal. Periksa target, hak akses, dan apakah skema sudah pernah diterapkan secara manual.`);
  process.exitCode = 1;
} finally { if (client) { await client.query("select pg_advisory_unlock(hashtext('rji-migrations'))").catch(() => {}); client.release(); } await pool.end(); }
