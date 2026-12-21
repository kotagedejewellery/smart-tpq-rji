import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import type { Pool } from 'pg';
import type { PoolClient } from 'pg';
import { adminTransaction, MasterError, requireActiveClass, requiredText } from './master';
import { PASSWORD_MAX, PASSWORD_MIN, passwordLengthValid } from '../password-rules';

export function parseEmail(value: unknown) {
  const email = requiredText(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new MasterError(400, 'Email tidak valid.');
  return email;
}

// The advisory lock serialises concurrent writers of the same address until the transaction ends.
async function requireUnusedEmail(client: PoolClient, email: string, exceptUserId = '') {
  await client.query("select pg_advisory_xact_lock(hashtext('rji-account-email'), hashtext($1))", [email]);
  if ((await client.query('select 1 from "user" where lower(email) = $1 and id <> $2', [email, exceptUserId])).rowCount)
    throw new MasterError(409, 'Email sudah digunakan.');
}

export async function listAccounts(db: Pool, actorId: string) {
  return adminTransaction(db, actorId, async client => {
    const result = await client.query('select u.id, u.name, u.email, r.role, r.enabled from "user" u join user_role r on r.user_id = u.id order by u.name, u.id');
    return result.rows;
  });
}

export async function createAccount(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, client => insertAccount(client, actorId, input));
}

// Caller runs inside an admin transaction; shared by the account and teacher workspaces.
export async function insertAccount(client: PoolClient, actorId: string, input: Record<string, unknown>) {
  const name = requiredText(input.name, 'Nama', 150);
  const email = parseEmail(input.email);
  const role = input.role;
  if (role !== 'guru' && role !== 'wali') throw new MasterError(400, 'Peran harus guru atau wali.');
  const password = input.password;
  if (!passwordLengthValid(password)) throw new MasterError(400, `Kata sandi harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.`);
  await requireUnusedEmail(client, email);
  const id = randomUUID();
  const passwordHash = await hashPassword(password);
  await client.query('insert into "user" (id, name, email, "emailVerified") values ($1, $2, $3, false)', [id, name, email]);
  await client.query('insert into "account" (id, "accountId", "providerId", "userId", password, "updatedAt") values ($1, $2, $3, $2, $4, now())', [randomUUID(), id, 'credential', passwordHash]);
  await client.query('insert into user_role (user_id, role) values ($1, $2)', [id, role]);
  await client.query('insert into access_audit (id, actor_id, action, target_user_id) values ($1, $2, $3, $4)', [randomUUID(), actorId, 'account_created', id]);
  return { id, name, email, role };
}

export async function linkAccess(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const userId = requiredText(input.userId, 'Akun', 100);
    const targetId = requiredText(input.targetId, 'Tujuan', 100);
    const role = input.role;
    if (role !== 'guru' && role !== 'wali') throw new MasterError(400, 'Peran harus guru atau wali.');
    const user = await client.query('select role from user_role where user_id = $1 and enabled for share', [userId]);
    if (user.rows[0]?.role !== role) throw new MasterError(400, 'Akun tidak memiliki peran yang sesuai.');
    if (role === 'guru') await requireActiveClass(client, targetId, 'Kelas atau santri tidak ditemukan.');
    else if (!(await client.query('select id from student where id = $1', [targetId])).rowCount) throw new MasterError(400, 'Kelas atau santri tidak ditemukan.');
    const inserted = await client.query(role === 'guru'
      ? 'insert into teacher_class (user_id, class_id) values ($1, $2) on conflict do nothing returning user_id'
      : 'insert into guardian_student (user_id, student_id) values ($1, $2) on conflict do nothing returning user_id', [userId, targetId]);
    if (inserted.rowCount) await client.query('insert into access_audit (id, actor_id, action, target_user_id, target_id) values ($1, $2, $3, $4, $5)', [randomUUID(), actorId, role === 'guru' ? 'teacher_assigned' : 'guardian_linked', userId, targetId]);
    return { userId, targetId, role, created: Boolean(inserted.rowCount) };
  });
}

export async function listAccessLinks(db: Pool, actorId: string) {
  return adminTransaction(db, actorId, async client => {
    const result = await client.query(`
      select t.user_id as "userId", u.name as "userName", 'guru' as role, c.id as "targetId", c.name as "targetName"
      from teacher_class t join "user" u on u.id = t.user_id join school_class c on c.id = t.class_id
      union all
      select g.user_id as "userId", u.name as "userName", 'wali' as role, s.id as "targetId", s.name as "targetName"
      from guardian_student g join "user" u on u.id = g.user_id join student s on s.id = g.student_id
      order by "userName", "targetName"`);
    return result.rows;
  });
}

export async function unlinkAccess(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const userId = requiredText(input.userId, 'Akun', 100);
    const targetId = requiredText(input.targetId, 'Tujuan', 100);
    const role = input.role;
    if (role !== 'guru' && role !== 'wali') throw new MasterError(400, 'Peran harus guru atau wali.');
    const deleted = await client.query(role === 'guru'
      ? 'delete from teacher_class where user_id = $1 and class_id = $2 returning user_id'
      : 'delete from guardian_student where user_id = $1 and student_id = $2 returning user_id', [userId, targetId]);
    // A teacher who no longer teaches the class stops being its wali kelas.
    if (deleted.rowCount && role === 'guru') await client.query('update school_class set homeroom_teacher_id = null where id = $2 and homeroom_teacher_id = $1', [userId, targetId]);
    if (deleted.rowCount) await client.query('insert into access_audit (id, actor_id, action, target_user_id, target_id) values ($1, $2, $3, $4, $5)', [randomUUID(), actorId, role === 'guru' ? 'teacher_unassigned' : 'guardian_unlinked', userId, targetId]);
    return { userId, targetId, role, removed: Boolean(deleted.rowCount) };
  });
}

export async function resetAccountPassword(db: Pool, actorId: string, targetId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    if (actorId === targetId) throw new MasterError(400, 'Pemulihan akun sendiri belum tersedia.');
    const target = await client.query('select role from user_role where user_id = $1 for update', [targetId]);
    if (!target.rowCount || !['guru', 'wali'].includes(target.rows[0].role)) throw new MasterError(404, 'Akun guru atau wali tidak ditemukan.');
    const password = input.password;
    if (!passwordLengthValid(password)) throw new MasterError(400, `Kata sandi harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.`);
    const credentials = await client.query('select id from "account" where "userId" = $1 and "providerId" = $2 for update', [targetId, 'credential']);
    if (credentials.rowCount !== 1) throw new MasterError(409, 'Akun tidak memiliki satu kredensial yang valid.');
    const hash = await hashPassword(password);
    await client.query('update "account" set password = $1, "updatedAt" = now() where id = $2', [hash, credentials.rows[0].id]);
    await client.query('update "session" set "expiresAt" = now() where "userId" = $1 and "expiresAt" > now()', [targetId]);
    // The admin-set password is temporary; any outstanding emailed link stops working.
    await client.query('update user_role set must_change_password = true where user_id = $1', [targetId]);
    await client.query("delete from verification where value = $1 and identifier like 'reset-password:%'", [targetId]);
    await client.query('insert into credential_audit (id, actor_id, target_user_id, action) values ($1,$2,$3,$4)', [randomUUID(), actorId, targetId, 'password_reset']);
    return { id: targetId, reset: true };
  });
}

// Admins correct a teacher's or guardian's name and sign-in email; the role stays fixed.
export async function updateAccount(db: Pool, actorId: string, targetId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const name = requiredText(input.name, 'Nama', 150);
    const email = parseEmail(input.email);
    const target = await client.query(`select u.name, u.email, r.role from "user" u join user_role r on r.user_id = u.id where u.id = $1 for update of u`, [targetId]);
    if (!target.rowCount || !['guru', 'wali'].includes(target.rows[0].role)) throw new MasterError(404, 'Akun guru atau wali tidak ditemukan.');
    const before = { name: target.rows[0].name as string, email: target.rows[0].email as string };
    await requireUnusedEmail(client, email, targetId);
    const after = { name, email };
    if (before.name !== after.name || before.email !== after.email) {
      await client.query('update "user" set name = $1, email = $2, "updatedAt" = now() where id = $3', [name, email, targetId]);
      await client.query('insert into account_profile_audit (id, actor_id, target_user_id, before_data, after_data) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, targetId, before, after]);
    }
    return { id: targetId, ...after };
  });
}

export async function setAccountEnabled(db: Pool, actorId: string, targetId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    if (actorId === targetId || typeof input.enabled !== 'boolean') throw new MasterError(400, 'Status akun tidak valid.');
    const target = await client.query('select role, enabled from user_role where user_id=$1 for update', [targetId]);
    if (!target.rowCount || !['guru', 'wali'].includes(target.rows[0].role)) throw new MasterError(404, 'Akun guru atau wali tidak ditemukan.');
    if (target.rows[0].enabled !== input.enabled) {
      await client.query('update user_role set enabled=$1 where user_id=$2', [input.enabled, targetId]);
      if (!input.enabled) {
        await client.query('update "session" set "expiresAt"=now() where "userId"=$1 and "expiresAt">now()', [targetId]);
        await client.query("delete from verification where value=$1 and identifier like 'reset-password:%'", [targetId]);
      }
      await client.query('insert into account_status_audit (id,actor_id,target_user_id,enabled) values ($1,$2,$3,$4)', [randomUUID(), actorId, targetId, input.enabled]);
    }
    return { id: targetId, enabled: input.enabled };
  });
}
