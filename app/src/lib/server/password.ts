import { randomUUID } from 'node:crypto';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import type { Pool } from 'pg';
import { MasterError } from './master';
import { PASSWORD_MAX, PASSWORD_MIN, passwordLengthValid } from '../password-rules';

export async function changeOwnPassword(db: Pool, userId: string, sessionId: string, input: Record<string, unknown>) {
  const current = input.currentPassword, next = input.newPassword;
  if (typeof current !== 'string' || current.length > 128 || !passwordLengthValid(next)) throw new MasterError(400, `Kata sandi baru harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.`);
  const client = await db.connect();
  let invalid = false;
  try {
    await client.query('begin');
    const user = await client.query('select r.must_change_password from user_role r where r.user_id=$1 and r.enabled for update', [userId]);
    if (!user.rowCount) throw new MasterError(403, 'Akses ditolak.');
    if (user.rows[0].must_change_password && current === next) throw new MasterError(400, 'Kata sandi baru harus berbeda dari kata sandi sementara.');
    const session = await client.query('select id from "session" where id=$1 and "userId"=$2 and "expiresAt">now() for update', [sessionId, userId]);
    if (!session.rowCount) throw new MasterError(401, 'Sesi telah berakhir.');
    await client.query(`insert into password_change_attempt (user_id,window_started,attempts) values ($1,now(),0)
      on conflict (user_id) do update set window_started = case when password_change_attempt.window_started < now() - interval '1 minute' then now() else password_change_attempt.window_started end,
      attempts = case when password_change_attempt.window_started < now() - interval '1 minute' then 0 else password_change_attempt.attempts end`, [userId]);
    const limit = await client.query('select attempts from password_change_attempt where user_id=$1 for update', [userId]);
    if (limit.rows[0].attempts >= 5) throw new MasterError(429, 'Terlalu banyak percobaan. Coba lagi nanti.');
    const credentials = await client.query('select id, password from "account" where "userId"=$1 and "providerId"=$2 for update', [userId, 'credential']);
    if (credentials.rowCount !== 1 || !credentials.rows[0].password) throw new MasterError(409, 'Kredensial akun tidak tersedia.');
    if (!await verifyPassword({ hash: credentials.rows[0].password, password: current })) {
      await client.query('update password_change_attempt set attempts=attempts+1 where user_id=$1', [userId]);
      await client.query('commit');
      invalid = true;
    } else {
      const hash = await hashPassword(next);
      await client.query('update "account" set password=$1, "updatedAt"=now() where id=$2', [hash, credentials.rows[0].id]);
      await client.query('update "session" set "expiresAt"=now() where "userId"=$1 and id<>$2 and "expiresAt">now()', [userId, sessionId]);
      await client.query('update password_change_attempt set attempts=0, window_started=now() where user_id=$1', [userId]);
      await client.query('update user_role set must_change_password=false where user_id=$1', [userId]);
      await client.query('insert into password_change_audit (id,user_id) values ($1,$2)', [randomUUID(), userId]);
      await client.query('commit');
    }
  } catch (err) { await client.query('rollback'); throw err; }
  finally { client.release(); }
  if (invalid) throw new MasterError(400, 'Kata sandi saat ini tidak sesuai.');
  return { changed: true };
}
