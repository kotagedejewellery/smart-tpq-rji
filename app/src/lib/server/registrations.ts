import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { profileFields } from '../student-profile-fields';
import { adminTransaction, insertStudent, MasterError, requiredText } from './master';
import { insertAccount, parseEmail } from './accounts';
import { parseField, parseProfile, writeProfile } from './student-profile';

// Pendaftaran santri baru (admin only): applicants are recorded with biodata and guardian contact, then accepted,
// rejected (with a reason) or cancelled. Accepting is all-or-nothing: the student with its placement, the biodata and,
// optionally, a new wali account (temporary password, changed at first sign-in) or a link to an existing one.
export const registrationStates = ['baru', 'diterima', 'ditolak', 'dibatalkan'] as const;
const phoneField = { ...profileFields.find(f => f.key === 'parentPhone')!, label: 'No. HP wali' };

const columns = `r.id, r.state, r.student_name as "studentName", r.guardian_name as "guardianName", r.guardian_phone as "guardianPhone",
  r.guardian_email as "guardianEmail", r.note, r.profile, r.version, r.class_id as "classId", c.name as "className", r.starts_on::text as "startsOn",
  r.student_id as "studentId", r.guardian_user_id as "guardianUserId", g.name as "guardianUserName", r.decision_reason as "decisionReason",
  r.decided_at as "decidedAt", r.created_at as "createdAt"`;
const from = `from student_registration r left join school_class c on c.id = r.class_id left join "user" g on g.id = r.guardian_user_id`;

function parseRegistration(input: Record<string, unknown>) {
  const studentName = requiredText(input.studentName, 'Nama calon santri', 150);
  const guardianName = requiredText(input.guardianName, 'Nama wali', 150);
  const guardianPhone = parseField(phoneField, input.guardianPhone);
  if (!guardianPhone) throw new MasterError(400, 'No. HP wali tidak valid.');
  const guardianEmail = typeof input.guardianEmail === 'string' && input.guardianEmail.trim() ? parseEmail(input.guardianEmail) : null;
  if (input.note !== undefined && input.note !== null && typeof input.note !== 'string') throw new MasterError(400, 'Catatan tidak valid.');
  const note = typeof input.note === 'string' && input.note.trim() ? input.note.trim() : null;
  if (note && note.length > 500) throw new MasterError(400, 'Catatan maksimal 500 karakter.');
  if (typeof input.profile !== 'object' || input.profile === null || Array.isArray(input.profile)) throw new MasterError(400, 'Data biodata tidak lengkap.');
  const profile = parseProfile(input.profile as Record<string, unknown>);
  return { studentName, guardianName, guardianPhone: String(guardianPhone), guardianEmail, note, profile };
}

async function readRegistration(client: PoolClient, id: string, lock = false) {
  const row = (await client.query(`select ${columns} ${from} where r.id = $1${lock ? ' for update of r' : ''}`, [id])).rows[0];
  if (!row) throw new MasterError(404, 'Pendaftar tidak ditemukan.');
  return row;
}

async function audit(client: PoolClient, actorId: string, id: string, action: string, before: unknown, after: unknown) {
  await client.query('insert into student_registration_audit (id, registration_id, actor_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)',
    [randomUUID(), id, actorId, action, before == null ? null : JSON.stringify(before), after == null ? null : JSON.stringify(after)]);
}

// Open applicants carry warnings: a student with the same name (and birth date, when given), and a wali account using
// the guardian's email, to link instead of creating a second one.
export async function listRegistrations(db: Pool, actorId: string) {
  return adminTransaction(db, actorId, async client => (await client.query(`select ${columns},
      case when r.state = 'baru' then coalesce((select json_agg(json_build_object('studentId', s.id, 'name', s.name, 'className', cur.name) order by s.name, s.id)
        from student s left join student_profile p on p.student_id = s.id
        left join lateral (select sc.name from class_enrollment e join school_class sc on sc.id = e.class_id
          where e.student_id = s.id and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date) limit 1) cur on true
        where lower(btrim(s.name)) = lower(btrim(r.student_name))
          and (r.profile->>'birthDate' is null or p.birth_date = (r.profile->>'birthDate')::date)), '[]'::json) else '[]'::json end as duplicates,
      case when r.state = 'baru' then (select json_build_object('id', u.id, 'name', u.name) from "user" u join user_role ur on ur.user_id = u.id and ur.role = 'wali' and ur.enabled
        where r.guardian_email is not null and lower(u.email) = lower(r.guardian_email) limit 1) end as "guardianAccount"
    ${from} order by (r.state = 'baru') desc, r.created_at desc, r.id`)).rows);
}

export async function createRegistration(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const data = parseRegistration(input), id = randomUUID();
    await client.query(`insert into student_registration (id, state, student_name, guardian_name, guardian_phone, guardian_email, note, profile, created_by)
      values ($1,'baru',$2,$3,$4,$5,$6,$7,$8)`, [id, data.studentName, data.guardianName, data.guardianPhone, data.guardianEmail, data.note, JSON.stringify(data.profile), actorId]);
    await audit(client, actorId, id, 'created', null, data);
    return readRegistration(client, id);
  });
}

async function openRegistration(client: PoolClient, id: string, version: unknown) {
  const current = await readRegistration(client, id, true);
  if (current.state !== 'baru') throw new MasterError(409, 'Pendaftar ini sudah diputuskan.');
  if (version !== current.version) throw new MasterError(409, 'Data pendaftar telah diubah pengguna lain. Muat ulang sebelum menyimpan.');
  return current;
}

export async function updateRegistration(db: Pool, actorId: string, id: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const current = await openRegistration(client, id, input.version);
    const data = parseRegistration(input);
    await client.query(`update student_registration set student_name=$1, guardian_name=$2, guardian_phone=$3, guardian_email=$4, note=$5, profile=$6,
      version = version + 1, updated_at = now() where id = $7`, [data.studentName, data.guardianName, data.guardianPhone, data.guardianEmail, data.note, JSON.stringify(data.profile), id]);
    const { profile, studentName, guardianName, guardianPhone, guardianEmail, note } = current;
    await audit(client, actorId, id, 'updated', { studentName, guardianName, guardianPhone, guardianEmail, note, profile }, data);
    return readRegistration(client, id);
  });
}

export async function decideRegistration(db: Pool, actorId: string, id: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const current = await openRegistration(client, id, input.version);
    if (input.action === 'tolak' || input.action === 'batal') {
      const reason = input.action === 'tolak' ? requiredText(input.reason, 'Alasan penolakan', 300)
        : typeof input.reason === 'string' && input.reason.trim() ? requiredText(input.reason, 'Alasan pembatalan', 300) : null;
      const state = input.action === 'tolak' ? 'ditolak' : 'dibatalkan';
      await client.query(`update student_registration set state=$1, decision_reason=$2, decided_by=$3, decided_at=now(), version=version+1, updated_at=now() where id=$4`, [state, reason, actorId, id]);
      await audit(client, actorId, id, input.action === 'tolak' ? 'rejected' : 'cancelled', null, { reason });
      return readRegistration(client, id);
    }
    if (input.action !== 'terima') throw new MasterError(400, 'Keputusan tidak valid.');
    const guardian = (typeof input.guardian === 'object' && input.guardian !== null ? input.guardian : { mode: 'tidak' }) as Record<string, unknown>;
    if (!['tidak', 'baru', 'tautkan'].includes(guardian.mode as string)) throw new MasterError(400, 'Pilihan akun wali tidak valid.');
    const student = await insertStudent(client, actorId, { name: current.studentName, nis: input.nis ?? '', classId: input.classId, startsOn: input.startsOn });
    const values = Object.fromEntries(profileFields.map(f => [f.key, current.profile?.[f.key] ?? null]));
    const filled = profileFields.filter(f => values[f.key] !== null);
    if (filled.length) await writeProfile(client, actorId, student.id, values, filled);
    let guardianUserId: string | null = null;
    if (guardian.mode === 'baru') {
      if (!current.guardianEmail) throw new MasterError(400, 'Isi email wali pada data pendaftar untuk membuat akun wali.');
      const account = await insertAccount(client, actorId, { name: current.guardianName, email: current.guardianEmail, role: 'wali', password: guardian.password });
      await client.query('update user_role set must_change_password = true where user_id = $1', [account.id]);
      guardianUserId = account.id;
    } else if (guardian.mode === 'tautkan') {
      const userId = requiredText(guardian.userId, 'Akun wali', 100);
      const role = await client.query('select role from user_role where user_id = $1 and enabled for share', [userId]);
      if (role.rows[0]?.role !== 'wali') throw new MasterError(400, 'Pilih akun wali yang aktif.');
      guardianUserId = userId;
    }
    if (guardianUserId) {
      await client.query('insert into guardian_student (user_id, student_id) values ($1, $2)', [guardianUserId, student.id]);
      await client.query('insert into access_audit (id, actor_id, action, target_user_id, target_id) values ($1, $2, $3, $4, $5)', [randomUUID(), actorId, 'guardian_linked', guardianUserId, student.id]);
    }
    await client.query(`update student_registration set state='diterima', class_id=$1, starts_on=$2, student_id=$3, guardian_user_id=$4,
      decided_by=$5, decided_at=now(), version=version+1, updated_at=now() where id=$6`, [student.classId, student.startsOn, student.id, guardianUserId, actorId, id]);
    await audit(client, actorId, id, 'accepted', null, { studentId: student.id, nis: student.nis, classId: student.classId, startsOn: student.startsOn, guardianMode: guardian.mode, guardianUserId });
    return readRegistration(client, id);
  });
}
