import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { adminTransaction, MasterError, requireActiveClass } from './master';
import { insertAccount } from './accounts';
import { parseField } from './student-profile';
import { teacherProfileFields } from '../teacher-profile-fields';
import type { ProfileValues } from '../student-profile-fields';

const selectProfile = teacherProfileFields.map(f => `p.${f.column}${f.type === 'date' ? '::text' : ''} as "${f.key}"`).join(', ');

// Classes a teacher teaches (teacher_class), with their angkatan; inactive classes are kept for history.
async function teacherClasses(client: PoolClient, teacherId: string) {
  return (await client.query(`select c.id, c.name, c.active, co.name as "cohortName"
    from teacher_class t join school_class c on c.id = t.class_id left join cohort co on co.id = c.cohort_id
    where t.user_id = $1 order by co.name nulls last, c.name, c.id`, [teacherId])).rows;
}

export async function listTeachers(db: Pool, actorId: string) {
  return adminTransaction(db, actorId, async client => {
    const result = await client.query(`select u.id, u.name, u.email, r.enabled, p.gender, p.phone,
        coalesce((select json_agg(json_build_object('id', c.id, 'name', c.name, 'active', c.active, 'cohortName', co.name) order by co.name nulls last, c.name, c.id)
          from teacher_class t join school_class c on c.id = t.class_id left join cohort co on co.id = c.cohort_id where t.user_id = u.id), '[]') as classes
      from "user" u join user_role r on r.user_id = u.id and r.role = 'guru' left join teacher_profile p on p.user_id = u.id
      order by u.name, u.id`);
    return result.rows;
  });
}

function parseClassIds(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 100 || value.some(id => typeof id !== 'string' || !id || id.length > 100)) throw new MasterError(400, 'Daftar kelas tidak valid.');
  return [...new Set(value as string[])];
}

// Replaces the set of classes; only newly added classes must be active. Each change is audited like a single assignment.
async function replaceClasses(client: PoolClient, actorId: string, teacherId: string, classIds: string[]) {
  const current = new Set((await client.query('select class_id from teacher_class where user_id = $1 for update', [teacherId])).rows.map(row => row.class_id as string));
  const added = classIds.filter(id => !current.has(id)), removed = [...current].filter(id => !classIds.includes(id));
  for (const classId of added) {
    await requireActiveClass(client, classId);
    await client.query('insert into teacher_class (user_id, class_id) values ($1, $2)', [teacherId, classId]);
    await client.query('insert into access_audit (id, actor_id, action, target_user_id, target_id) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, 'teacher_assigned', teacherId, classId]);
  }
  for (const classId of removed) {
    await client.query('delete from teacher_class where user_id = $1 and class_id = $2', [teacherId, classId]);
    await client.query('update school_class set homeroom_teacher_id = null where id = $2 and homeroom_teacher_id = $1', [teacherId, classId]);
    await client.query('insert into access_audit (id, actor_id, action, target_user_id, target_id) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, 'teacher_unassigned', teacherId, classId]);
  }
}

export async function createTeacher(db: Pool, actorId: string, input: Record<string, unknown>) {
  const classIds = parseClassIds(input.classIds ?? []);
  return adminTransaction(db, actorId, async client => {
    const account = await insertAccount(client, actorId, { name: input.name, email: input.email, password: input.password, role: 'guru' });
    await replaceClasses(client, actorId, account.id, classIds);
    return { id: account.id, name: account.name, email: account.email, classes: await teacherClasses(client, account.id) };
  });
}

export async function setTeacherClasses(db: Pool, actorId: string, teacherId: string, input: Record<string, unknown>) {
  const classIds = parseClassIds(input.classIds);
  return adminTransaction(db, actorId, async client => {
    const teacher = await client.query(`select 1 from user_role where user_id = $1 and role = 'guru' for update`, [teacherId]);
    if (!teacher.rowCount) throw new MasterError(404, 'Guru tidak ditemukan.');
    await replaceClasses(client, actorId, teacherId, classIds);
    return { id: teacherId, classes: await teacherClasses(client, teacherId) };
  });
}

// Admin, or the teacher themself. Any other request is reported as missing so it reveals nothing.
async function profileTransaction<T>(db: Pool, actorId: string, teacherId: string, action: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('begin');
    const allowed = await client.query(`select 1 from user_role actor join user_role target on target.user_id = $2 and target.role = 'guru'
      where actor.user_id = $1 and actor.enabled and (actor.role = 'admin' or actor.user_id = target.user_id) for share of actor`, [actorId, teacherId]);
    if (!allowed.rowCount) throw new MasterError(404, 'Guru tidak ditemukan.');
    const result = await action(client);
    await client.query('commit');
    return result;
  } catch (err) { await client.query('rollback'); throw err; }
  finally { client.release(); }
}

async function readProfile(client: PoolClient, teacherId: string) {
  const user = (await client.query('select name, email from "user" where id = $1', [teacherId])).rows[0];
  const row = (await client.query(`select ${selectProfile}, p.version from teacher_profile p where p.user_id = $1`, [teacherId])).rows[0];
  const values: ProfileValues = Object.fromEntries(teacherProfileFields.map(f => [f.key, row?.[f.key] ?? null]));
  return { teacherId, name: user.name as string, email: user.email as string, version: (row?.version ?? 0) as number, values, classes: await teacherClasses(client, teacherId) };
}

export const getTeacherProfile = (db: Pool, actorId: string, teacherId: string) =>
  profileTransaction(db, actorId, teacherId, client => readProfile(client, teacherId));

// Full replacement: every field must be sent (empty means cleared) so a partial client can never wipe data silently.
export async function updateTeacherProfile(db: Pool, actorId: string, teacherId: string, input: Record<string, unknown>) {
  if (teacherProfileFields.some(f => !(f.key in input))) throw new MasterError(400, 'Data diri tidak lengkap.');
  const values: ProfileValues = Object.fromEntries(teacherProfileFields.map(f => [f.key, parseField(f, input[f.key])]));
  return profileTransaction(db, actorId, teacherId, async client => {
    await client.query('select 1 from "user" where id = $1 for update', [teacherId]);
    const stored = (await client.query(`select ${selectProfile}, p.version from teacher_profile p where p.user_id = $1`, [teacherId])).rows[0];
    if (input.version !== (stored?.version ?? 0)) throw new MasterError(409, 'Data diri telah diubah pengguna lain. Muat ulang sebelum menyimpan.');
    const changed = teacherProfileFields.filter(f => (stored?.[f.key] ?? null) !== values[f.key]);
    if (changed.length) {
      const columns = teacherProfileFields.map(f => f.column);
      await client.query(`insert into teacher_profile (user_id, ${columns.join(', ')}, updated_by)
        values ($1, ${columns.map((_, i) => `$${i + 2}`).join(', ')}, $${columns.length + 2})
        on conflict (user_id) do update set ${columns.map(c => `${c} = excluded.${c}`).join(', ')},
          version = teacher_profile.version + 1, updated_by = excluded.updated_by, updated_at = now()`,
        [teacherId, ...teacherProfileFields.map(f => values[f.key]), actorId]);
      await client.query('insert into teacher_profile_audit (id, actor_id, teacher_id, fields) values ($1,$2,$3,$4)', [randomUUID(), actorId, teacherId, changed.map(f => f.label)]);
    }
    return readProfile(client, teacherId);
  });
}

// One teacher's account, assignment and personal-data events, newest first (admin only).
export async function teacherHistory(db: Pool, actorId: string, teacherId: string) {
  return adminTransaction(db, actorId, async client => {
    if (!(await client.query(`select 1 from user_role where user_id = $1 and role = 'guru'`, [teacherId])).rowCount) throw new MasterError(404, 'Guru tidak ditemukan.');
    return (await client.query(`select e.id, e.created_at as "createdAt", e.action, e.detail, u.name as "actorName" from (
        select a.id, a.actor_id, a.created_at, a.action, c.name as detail from access_audit a left join school_class c on c.id = a.target_id where a.target_user_id = $1
        union all select id, actor_id, created_at, 'teacher_profile_updated', array_to_string(fields, ', ') from teacher_profile_audit where teacher_id = $1
        union all select id, actor_id, created_at, case when enabled then 'account_enabled' else 'account_disabled' end, null from account_status_audit where target_user_id = $1
        union all select id, actor_id, created_at, action, null from credential_audit where target_user_id = $1
        union all select id, actor_id, created_at, 'account_updated', null from account_profile_audit where target_user_id = $1
      ) e join "user" u on u.id = e.actor_id order by e.created_at desc, e.id desc limit 50`, [teacherId])).rows;
  });
}
