import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { hashPassword } from 'better-auth/crypto';
import pg from 'pg';

const [nameArg, emailArg] = process.argv.slice(2);
if (!nameArg || !emailArg || !process.env.DATABASE_URL) {
  console.error('Penggunaan: node scripts/bootstrap-admin.mjs "Nama Admin" email@example.com');
  console.error('Tetapkan DATABASE_URL ke target yang telah diverifikasi. Masukkan kata sandi dan konfirmasi melalui stdin.');
  process.exit(1);
}
const name = nameArg.trim(), email = emailArg.trim().toLowerCase();
if (!name || name.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
  console.error('Nama atau email tidak valid.');
  process.exit(1);
}
// Terminal input is muted; passwords are never passed as arguments or printed.
const muted = new Writable({ write(_chunk, _encoding, done) { done(); } });
const lines = createInterface({ input: process.stdin, output: muted, terminal: !!process.stdin.isTTY, crlfDelay: Infinity });
if (process.stdin.isTTY) console.error('Masukkan kata sandi (min. 12 karakter), lalu ulangi pada baris berikutnya:');
const entered = [];
for await (const line of lines) { entered.push(line); if (entered.length === 2) { lines.close(); break; } }
if (entered.length !== 2 || entered[0] !== entered[1] || entered[0].length < 12 || entered[0].length > 128) {
  console.error('Kata sandi tidak cocok atau panjangnya di luar 12 sampai 128 karakter.');
  process.exit(1);
}
const passwordHash = await hashPassword(entered[0]);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
let client;
try {
  client = await pool.connect();
  await client.query('begin');
  await client.query("select pg_advisory_xact_lock(hashtext('rji-bootstrap-admin'))");
  const existing = await client.query('select exists (select 1 from "user") as present');
  if (existing.rows[0].present) throw new Error('Bootstrap ditolak: sudah ada akun. Tidak ada data yang diubah.');
  const id = randomUUID();
  await client.query('insert into "user" (id, name, email, "emailVerified") values ($1, $2, $3, false)', [id, name, email]);
  await client.query('insert into "account" (id, "accountId", "providerId", "userId", password, "updatedAt") values ($1, $2, $3, $2, $4, now())', [randomUUID(), id, 'credential', passwordHash]);
  await client.query('insert into user_role (user_id, role) values ($1, $2)', [id, 'admin']);
  await client.query('commit');
  console.log('Admin pertama berhasil dibuat.');
} catch (err) {
  if (client) await client.query('rollback');
  console.error(err instanceof Error && err.message.startsWith('Bootstrap ditolak:') ? err.message : 'Bootstrap gagal. Pastikan target dan migrasi database sudah benar.');
  process.exitCode = 1;
} finally { client?.release(); await pool.end(); }
