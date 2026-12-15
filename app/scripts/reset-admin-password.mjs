// Server-side recovery for an admin account; admins cannot use the emailed reset link.
// Usage: DATABASE_URL=... node scripts/reset-admin-password.mjs --target host:port/db admin@example.com
import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { hashPassword } from 'better-auth/crypto';
import pg from 'pg';

const args = process.argv.slice(2);
const targetIndex = args.indexOf('--target');
const expected = targetIndex >= 0 ? args[targetIndex + 1] : '';
const emailArg = args.find((arg, index) => !arg.startsWith('--') && index !== targetIndex + 1);
let connection;
try { connection = new URL(process.env.DATABASE_URL ?? ''); } catch { /* validated below */ }
if (!connection || !['postgres:', 'postgresql:'].includes(connection.protocol) || !emailArg) {
  console.error('Penggunaan: node scripts/reset-admin-password.mjs --target host:port/database email-admin@example.com');
  console.error('Tetapkan DATABASE_URL ke target yang telah diverifikasi. Masukkan kata sandi baru dan konfirmasi melalui stdin.');
  process.exit(1);
}
const database = decodeURIComponent(connection.pathname.slice(1));
const actual = `${connection.hostname}:${connection.port || '5432'}/${database}`;
if (!database || expected !== actual) {
  console.error(`Verifikasi target, lalu jalankan: node scripts/reset-admin-password.mjs --target ${actual} ${emailArg}`);
  process.exit(1);
}
const email = emailArg.trim().toLowerCase();
// Terminal input is muted; passwords are never passed as arguments or printed.
const muted = new Writable({ write(_chunk, _encoding, done) { done(); } });
const lines = createInterface({ input: process.stdin, output: muted, terminal: !!process.stdin.isTTY, crlfDelay: Infinity });
if (process.stdin.isTTY) console.error('Masukkan kata sandi baru (min. 8 karakter), lalu ulangi pada baris berikutnya:');
const entered = [];
for await (const line of lines) { entered.push(line); if (entered.length === 2) { lines.close(); break; } }
if (entered.length !== 2 || entered[0] !== entered[1] || entered[0].length < 8 || entered[0].length > 128) {
  console.error('Kata sandi tidak cocok atau panjangnya di luar 8 sampai 128 karakter.');
  process.exit(1);
}
const passwordHash = await hashPassword(entered[0]);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
let client;
try {
  client = await pool.connect();
  await client.query('begin');
  const admin = await client.query(`select u.id from "user" u join user_role r on r.user_id = u.id
    where lower(u.email) = $1 and r.role = 'admin' for update of r`, [email]);
  if (admin.rowCount !== 1) throw new Error('Pemulihan ditolak: akun admin dengan email tersebut tidak ditemukan. Tidak ada data yang diubah.');
  const id = admin.rows[0].id;
  const updated = await client.query('update "account" set password = $1, "updatedAt" = now() where "userId" = $2 and "providerId" = $3', [passwordHash, id, 'credential']);
  if (updated.rowCount !== 1) throw new Error('Pemulihan ditolak: akun admin tidak memiliki satu kredensial yang valid. Tidak ada data yang diubah.');
  await client.query('update "session" set "expiresAt" = now() where "userId" = $1 and "expiresAt" > now()', [id]);
  await client.query('update user_role set must_change_password = false where user_id = $1', [id]);
  await client.query('insert into password_change_audit (id, user_id, method) values ($1, $2, $3)', [randomUUID(), id, 'server']);
  await client.query('commit');
  console.log('Kata sandi admin diperbarui. Semua sesi admin tersebut telah diakhiri.');
} catch (err) {
  if (client) await client.query('rollback');
  console.error(err instanceof Error && err.message.startsWith('Pemulihan ditolak:') ? err.message : 'Pemulihan gagal. Pastikan target dan migrasi database sudah benar.');
  process.exitCode = 1;
} finally { client?.release(); await pool.end(); }
