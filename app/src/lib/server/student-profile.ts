import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { MasterError } from './master';
import { profileFields, type ProfileField, type ProfileValues } from '../student-profile-fields';

type Role = 'admin' | 'guru' | 'wali';
export const MAX_PHOTO_BYTES = 300 * 1024;

// Same scope as listStudents: admin all, guru the student's current class, wali linked children.
// A student outside the scope is reported as missing so its existence is not revealed.
async function scopedTransaction<T>(db: Pool, userId: string, studentId: string, action: (client: PoolClient, role: Role) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('begin');
    const access = await client.query(`select r.role from user_role r join student s on s.id = $2
      where r.user_id = $1 and r.enabled and (r.role = 'admin'
        or (r.role = 'guru' and exists (select 1 from class_enrollment e join teacher_class t on t.class_id = e.class_id and t.user_id = r.user_id
          where e.student_id = s.id and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date)))
        or (r.role = 'wali' and exists (select 1 from guardian_student g where g.user_id = r.user_id and g.student_id = s.id)))
      for share of r`, [userId, studentId]);
    if (!access.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
    const result = await action(client, access.rows[0].role);
    await client.query('commit');
    return result;
  } catch (err) { await client.query('rollback'); throw err; }
  finally { client.release(); }
}

function requireEditor(role: Role) { if (role === 'wali') throw new MasterError(403, 'Wali santri hanya dapat melihat biodata.'); }

export const selectList = profileFields.map(f => `p.${f.column}${f.type === 'date' ? '::text' : ''} as "${f.key}"`).join(', ');
const visibleFields = (role: Role) => profileFields.filter(f => role !== 'wali' || f.guardian);

async function readView(client: PoolClient, studentId: string, role: Role) {
  const row = (await client.query(`select ${selectList}, p.version from student_profile p where p.student_id = $1`, [studentId])).rows[0];
  const photo = (await client.query('select extract(epoch from updated_at) * 1000 as at from student_photo where student_id = $1', [studentId])).rows[0];
  const values: ProfileValues = Object.fromEntries(visibleFields(role).map(f => [f.key, row?.[f.key] ?? null]));
  return { studentId, version: row?.version ?? 0, canEdit: role !== 'wali', values, photo: photo ? Math.round(Number(photo.at)) : null };
}

export const getProfile = (db: Pool, userId: string, studentId: string) =>
  scopedTransaction(db, userId, studentId, (client, role) => readView(client, studentId, role));

const today = () => new Date().toISOString().slice(0, 10);
export function parseField(field: ProfileField, raw: unknown): string | number | null {
  if (raw === null || raw === '') return null;
  const invalid = () => new MasterError(400, `${field.label} tidak valid.`);
  if (field.type === 'count') {
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' && /^\d+$/.test(raw.trim()) ? Number(raw) : NaN;
    if (!Number.isInteger(n) || n < 1 || n > 30) throw invalid();
    return n;
  }
  if (typeof raw !== 'string') throw invalid();
  const value = raw.trim();
  if (!value) return null;
  if (field.type === 'gender') { if (value !== 'L' && value !== 'P') throw invalid(); return value; }
  if (field.type === 'date') {
    const parsed = new Date(`${value}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value || value < '1950-01-01' || value > today()) throw invalid();
    return value;
  }
  if (value.length > (field.max ?? 0) || /[\u0000-\u0008\u000b-\u001f\u007f]/.test(value)) throw invalid();
  if (field.type === 'phone' && !/^\+?[0-9][0-9 ()-]{5,19}$/.test(value)) throw invalid();
  return value;
}

// Full replacement: every field must be sent (empty means cleared) so a partial client can never wipe data silently.
export function parseProfile(input: Record<string, unknown>): ProfileValues {
  if (profileFields.some(f => !(f.key in input))) throw new MasterError(400, 'Data biodata tidak lengkap.');
  const values: ProfileValues = Object.fromEntries(profileFields.map(f => [f.key, parseField(f, input[f.key])]));
  if (values.childOrder !== null && values.siblingCount !== null && Number(values.childOrder) > Number(values.siblingCount))
    throw new MasterError(400, 'Anak ke- tidak boleh lebih besar dari jumlah bersaudara.');
  return values;
}

export async function updateProfile(db: Pool, userId: string, studentId: string, input: Record<string, unknown>) {
  const values = parseProfile(input);
  return scopedTransaction(db, userId, studentId, async (client, role) => {
    requireEditor(role);
    // Serialises the first insert as well as later updates for this student.
    await client.query('select 1 from student where id = $1 for update', [studentId]);
    const stored = (await client.query(`select ${selectList}, p.version from student_profile p where p.student_id = $1`, [studentId])).rows[0];
    if (input.version !== (stored?.version ?? 0)) throw new MasterError(409, 'Biodata telah diubah pengguna lain. Muat ulang sebelum menyimpan.');
    const changed = profileFields.filter(f => (stored?.[f.key] ?? null) !== values[f.key]);
    if (!changed.length) return readView(client, studentId, role);
    await writeProfile(client, userId, studentId, values, changed);
    return readView(client, studentId, role);
  });
}

// Caller holds the student row lock. Stores every field, bumps the version and audits the changed labels only.
export async function writeProfile(client: PoolClient, userId: string, studentId: string, values: ProfileValues, changed: ProfileField[]) {
  const columns = profileFields.map(f => f.column);
  await client.query(`insert into student_profile (student_id, ${columns.join(', ')}, updated_by)
    values ($1, ${columns.map((_, i) => `$${i + 2}`).join(', ')}, $${columns.length + 2})
    on conflict (student_id) do update set ${columns.map(c => `${c} = excluded.${c}`).join(', ')},
      version = student_profile.version + 1, updated_by = excluded.updated_by, updated_at = now()`,
    [studentId, ...profileFields.map(f => values[f.key]), userId]);
  await client.query('insert into student_profile_audit (id, actor_id, student_id, action, fields) values ($1,$2,$3,$4,$5)',
    [randomUUID(), userId, studentId, 'profile_updated', changed.map(f => f.label)]);
}

// Only JPEG and WebP; the declared type must match the file signature.
export function photoType(bytes: Uint8Array): 'image/jpeg' | 'image/webp' | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes.length > 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function savePhoto(db: Pool, userId: string, studentId: string, bytes: Uint8Array, declared: string) {
  if (!bytes.length) throw new MasterError(400, 'Foto kosong.');
  if (bytes.length > MAX_PHOTO_BYTES) throw new MasterError(413, 'Foto terlalu besar; batas 300 KB.');
  const type = photoType(bytes);
  if (!type || type !== declared) throw new MasterError(400, 'Foto harus berformat JPEG atau WebP.');
  return scopedTransaction(db, userId, studentId, async (client, role) => {
    requireEditor(role);
    await client.query(`insert into student_photo (student_id, content, mime_type, updated_by) values ($1,$2,$3,$4)
      on conflict (student_id) do update set content = excluded.content, mime_type = excluded.mime_type, updated_by = excluded.updated_by, updated_at = now()`,
      [studentId, Buffer.from(bytes), type, userId]);
    await client.query('insert into student_profile_audit (id, actor_id, student_id, action) values ($1,$2,$3,$4)', [randomUUID(), userId, studentId, 'photo_updated']);
    return readView(client, studentId, role);
  });
}

export async function deletePhoto(db: Pool, userId: string, studentId: string) {
  return scopedTransaction(db, userId, studentId, async (client, role) => {
    requireEditor(role);
    const removed = await client.query('delete from student_photo where student_id = $1', [studentId]);
    if (!removed.rowCount) throw new MasterError(404, 'Foto tidak ditemukan.');
    await client.query('insert into student_profile_audit (id, actor_id, student_id, action) values ($1,$2,$3,$4)', [randomUUID(), userId, studentId, 'photo_deleted']);
    return readView(client, studentId, role);
  });
}

export async function readPhoto(db: Pool, userId: string, studentId: string) {
  return scopedTransaction(db, userId, studentId, async client => {
    const photo = (await client.query('select content, mime_type as "mimeType" from student_photo where student_id = $1', [studentId])).rows[0];
    if (!photo) throw new MasterError(404, 'Foto tidak ditemukan.');
    return photo as { content: Buffer; mimeType: string };
  });
}
