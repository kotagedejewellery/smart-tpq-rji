import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { parseStudentCsv } from '../operations';
import { classJilidOptions } from '../class-jilid';

// The TPQ's local date (Asia/Jakarta) as YYYY-MM-DD.
export const jakartaToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

export class MasterError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function requiredText(value: unknown, label: string, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new MasterError(400, `${label} tidak valid.`);
  return value.trim();
}

export function validDate(value: unknown): string {
  const date = requiredText(value, 'Tanggal', 10);
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000-') || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new MasterError(400, 'Tanggal tidak valid.');
  return date;
}

export async function adminTransaction<T>(db: Pool, userId: string, action: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('begin');
    const role = await client.query('select role from user_role where user_id = $1 and enabled for share', [userId]);
    if (role.rows[0]?.role !== 'admin') throw new MasterError(403, 'Akses ditolak.');
    const result = await action(client);
    await client.query('commit');
    return result;
  } catch (err) {
    await client.query('rollback');
    if (typeof err === 'object' && err !== null && 'code' in err && (err.code === '23505' || err.code === '23P01')) throw new MasterError(409, 'Data sudah ada atau rentang tanggal bertumpang tindih.');
    throw err;
  } finally { client.release(); }
}

// New placements, assignments and lessons need an existing, active class; the share lock waits for a concurrent deactivate/delete.
export async function requireActiveClass(client: PoolClient, classId: string, notFound = 'Kelas tidak ditemukan.', inactive = 'Kelas nonaktif. Aktifkan kelas terlebih dahulu atau pilih kelas lain.') {
  const cls = await client.query('select active from school_class where id = $1 for share', [classId]);
  if (!cls.rowCount) throw new MasterError(400, notFound);
  if (!cls.rows[0].active) throw new MasterError(409, inactive);
}

// Includes the angkatan, jilid, assigned teachers (wali kelas) and the number of students placed today.
export async function listClasses(db: Pool, userId: string) {
  const result = await db.query(`select c.id, c.name, c.active, c.cohort_id as "cohortId", h.name as "cohortName", c.jilid,
      (select count(*)::int from class_enrollment e where e.class_id = c.id and e.starts_on <= current_date
        and (e.ends_on is null or e.ends_on >= current_date)) as "studentCount",
      coalesce((select array_agg(concat_ws(' ', case tp.gender when 'L' then 'Ustadz' when 'P' then 'Ustadzah' end, u.name) order by u.name)
        from teacher_class t join "user" u on u.id = t.user_id left join teacher_profile tp on tp.user_id = t.user_id
        join user_role tr on tr.user_id = t.user_id and tr.enabled where t.class_id = c.id), '{}') as teachers,
      coalesce((select json_agg(json_build_object('id', u.id, 'name', u.name) order by u.name) from teacher_class t join "user" u on u.id = t.user_id
        join user_role tr on tr.user_id = t.user_id and tr.enabled and tr.role = 'guru' where t.class_id = c.id), '[]') as "teacherOptions",
      c.homeroom_teacher_id as "homeroomTeacherId", (select name from "user" where id = c.homeroom_teacher_id) as "homeroomName"
    from school_class c left join cohort h on h.id = c.cohort_id
    join user_role r on r.user_id = $1 and r.enabled
    where r.role = 'admin' or (r.role = 'guru' and exists (
      select 1 from teacher_class t where t.user_id = r.user_id and t.class_id = c.id
    )) order by c.name, c.id`, [userId]);
  return result.rows;
}

function classJilid(value: unknown): string | null {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !(classJilidOptions as readonly string[]).includes(value)) throw new MasterError(400, 'Jilid kelas tidak valid.');
  return value;
}

async function classCohort(client: PoolClient, value: unknown): Promise<string | null> {
  if (value === null || value === '') return null;
  const id = requiredText(value, 'Angkatan', 100);
  if (!(await client.query('select 1 from cohort where id = $1 for share', [id])).rowCount) throw new MasterError(400, 'Angkatan tidak ditemukan.');
  return id;
}

// The wali kelas must be an enabled guru who teaches this class.
async function classHomeroom(client: PoolClient, classId: string, value: unknown): Promise<string | null> {
  if (value === null || value === '') return null;
  const id = requiredText(value, 'Wali kelas', 100);
  const teacher = await client.query(`select 1 from teacher_class t join user_role r on r.user_id = t.user_id and r.enabled and r.role = 'guru'
    where t.user_id = $1 and t.class_id = $2 for share of t`, [id, classId]);
  if (!teacher.rowCount) throw new MasterError(400, 'Wali kelas harus salah satu pengajar kelas ini.');
  return id;
}

export async function createClass(db: Pool, userId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    const name = requiredText(input.name, 'Nama kelas', 100);
    const cohortId = input.cohortId === undefined ? null : await classCohort(client, input.cohortId);
    const jilid = input.jilid === undefined ? null : classJilid(input.jilid);
    const id = randomUUID();
    await client.query('insert into school_class (id, name, cohort_id, jilid) values ($1, $2, $3, $4)', [id, name, cohortId, jilid]);
    return { id, name, cohortId, jilid };
  });
}

export async function updateClass(db: Pool, userId: string, classId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    // Fields left out keep their stored value, so a rename never undoes a concurrent status change and vice versa.
    if (input.name === undefined && input.active === undefined && input.cohortId === undefined && input.jilid === undefined && input.homeroomTeacherId === undefined) throw new MasterError(400, 'Tidak ada perubahan kelas.');
    if (input.active !== undefined && typeof input.active !== 'boolean') throw new MasterError(400, 'Status kelas tidak valid.');
    const current = await client.query('select name, active, cohort_id as "cohortId", jilid, homeroom_teacher_id as "homeroomTeacherId" from school_class where id = $1 for update', [classId]);
    if (!current.rowCount) throw new MasterError(404, 'Kelas tidak ditemukan.');
    const before = current.rows[0] as { name: string; active: boolean; cohortId: string | null; jilid: string | null; homeroomTeacherId: string | null };
    const name = input.name === undefined ? before.name : requiredText(input.name, 'Nama kelas', 100);
    const after = { name, active: input.active === undefined ? before.active : input.active as boolean,
      cohortId: input.cohortId === undefined ? before.cohortId : await classCohort(client, input.cohortId),
      jilid: input.jilid === undefined ? before.jilid : classJilid(input.jilid),
      homeroomTeacherId: input.homeroomTeacherId === undefined ? before.homeroomTeacherId : await classHomeroom(client, classId, input.homeroomTeacherId) };
    if (name !== before.name && (await client.query('select 1 from school_class where name = $1 and id <> $2', [name, classId])).rowCount)
      throw new MasterError(409, 'Nama kelas sudah digunakan.');
    if (before.active && !after.active && (await client.query('select 1 from class_enrollment where class_id = $1 and (ends_on is null or ends_on >= current_date) limit 1', [classId])).rowCount)
      throw new MasterError(409, 'Kelas masih memiliki santri aktif. Pindahkan santri ke kelas lain sebelum menonaktifkan.');
    if (before.name !== after.name || before.active !== after.active || before.cohortId !== after.cohortId || before.jilid !== after.jilid || before.homeroomTeacherId !== after.homeroomTeacherId) {
      await client.query('update school_class set name = $1, active = $2, cohort_id = $3, jilid = $4, homeroom_teacher_id = $6 where id = $5', [name, after.active, after.cohortId, after.jilid, classId, after.homeroomTeacherId]);
      const action = before.active === after.active ? 'class_updated' : after.active ? 'class_activated' : 'class_deactivated';
      await client.query('insert into class_audit (id, actor_id, class_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), userId, classId, action, before, after]);
    }
    return { id: classId, ...after };
  });
}

// Only a class that nothing has ever referenced may be erased; anything with history is deactivated instead.
export async function deleteClass(db: Pool, userId: string, classId: string) {
  return adminTransaction(db, userId, async client => {
    const current = await client.query('select name, active from school_class where id = $1 for update', [classId]);
    if (!current.rowCount) throw new MasterError(404, 'Kelas tidak ditemukan.');
    const used = await client.query(`select exists (select 1 from class_enrollment where class_id = $1)
      or exists (select 1 from teacher_class where class_id = $1) or exists (select 1 from lesson_session where class_id = $1)
      or exists (select 1 from report_card where class_id = $1) or exists (select 1 from access_audit where target_id = $1) as used`, [classId]);
    if (used.rows[0].used) throw new MasterError(409, 'Kelas sudah memiliki riwayat sehingga tidak dapat dihapus. Nonaktifkan kelas ini.');
    await client.query('delete from school_class where id = $1', [classId]);
    await client.query('insert into class_audit (id, actor_id, class_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,null)', [randomUUID(), userId, classId, 'class_deleted', current.rows[0]]);
    return { id: classId, deleted: true };
  });
}

export async function createStudent(db: Pool, userId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, client => insertStudent(client, userId, input));
}

// A new student (official NIS, or a temporary one when blank) placed in an active class; caller holds an admin transaction.
export async function insertStudent(client: PoolClient, userId: string, input: Record<string, unknown>) {
  if (input.nis !== undefined && typeof input.nis !== 'string') throw new MasterError(400, 'NIS tidak valid.');
  const temporary = !input.nis || !(input.nis as string).trim();
  const nis = temporary ? `ID-SEMENTARA-${randomUUID()}` : requiredText(input.nis, 'NIS', 50);
  if (!temporary && /^ID-SEMENTARA-/i.test(nis)) throw new MasterError(400, 'Awalan ID sementara tidak dapat digunakan sebagai NIS resmi.');
  if (!temporary) {
    await client.query('lock table student in share row exclusive mode');
    if ((await client.query('select 1 from student where lower(nis)=lower($1) limit 1', [nis])).rowCount) throw new MasterError(409, 'NIS sudah tersimpan.');
  }
  const name = requiredText(input.name, 'Nama santri', 150);
  const classId = requiredText(input.classId, 'Kelas', 100);
  const startsOn = validDate(input.startsOn);
  await requireActiveClass(client, classId);
  const id = randomUUID();
  await client.query('insert into student (id, nis, name, nis_temporary) values ($1, $2, $3, $4)', [id, nis, name, temporary]);
  await client.query('insert into class_enrollment (student_id, class_id, starts_on) values ($1, $2, $3)', [id, classId, startsOn]);
  await client.query('insert into student_creation_audit (id, actor_id, student_id, after_data) values ($1,$2,$3,$4)', [randomUUID(), userId, id, { nis, nisTemporary: temporary, name, classId, startsOn }]);
  return { id, nis, nisTemporary: temporary, name, classId, startsOn };
}

export async function importStudents(db: Pool, userId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    if (typeof input.csv !== 'string' || input.csv.length > 200_000) throw new MasterError(400, 'Berkas CSV tidak valid atau terlalu besar.');
    if (input.confirmed !== true) throw new MasterError(400, 'Konfirmasikan data dan status santri sebelum impor.');
    const startsOn = validDate(input.startsOn);
    const parsed = parseStudentCsv(input.csv);
    if (parsed.errors.length) throw new MasterError(400, parsed.errors[0]);
    if (!parsed.valid.length || parsed.valid.length > 500) throw new MasterError(400, 'Berkas harus berisi 1 sampai 500 santri.');
    if (parsed.valid.some(row => row.id)) await client.query('lock table student in share row exclusive mode');
    const classes = await client.query('select id, name, active from school_class for share');
    const existing = await client.query('select lower(nis) as nis from student where lower(nis) = any($1::text[])', [parsed.valid.filter(row => row.id).map(row => row.id.toLowerCase())]);
    if (existing.rowCount) throw new MasterError(409, 'Ada NIS yang sudah tersimpan. Tidak ada data yang diimpor.');
    const rows = parsed.valid.map(row => {
      const temporary = !row.id;
      const nis = temporary ? `ID-SEMENTARA-${randomUUID()}` : requiredText(row.id, 'NIS', 50);
      if (!temporary && /^ID-SEMENTARA-/i.test(nis)) throw new MasterError(400, 'Awalan ID sementara tidak dapat digunakan sebagai NIS resmi.');
      const name = requiredText(row.name, 'Nama santri', 150);
      const matches = classes.rows.filter(cls => cls.name === row.className);
      if (matches.length !== 1) throw new MasterError(400, `Kelas ${row.className} tidak ditemukan secara tepat.`);
      if (!matches[0].active) throw new MasterError(409, `Kelas ${row.className} nonaktif. Tidak ada data yang diimpor.`);
      return { nis, name, classId: matches[0].id, nisTemporary: temporary };
    });
    const provisional = rows.filter(row => row.nisTemporary);
    const keys = provisional.map(row => `${row.classId}:${row.name.toLowerCase()}`).sort();
    if (new Set(keys).size !== keys.length) throw new MasterError(409, 'Nama dan kelas tanpa NIS terulang dalam berkas; periksa identitas sebelum impor.');
    for (const key of keys) await client.query("select pg_advisory_xact_lock(hashtext('student-temp-import'), hashtext($1))", [key]);
    if (provisional.length) {
      const duplicates = await client.query(`select 1 from jsonb_to_recordset($1::jsonb) as x(name text, "classId" text)
        join student s on lower(s.name)=lower(x.name)
        join class_enrollment e on e.student_id=s.id and e.class_id=x."classId"
        where e.starts_on <= $2::date and (e.ends_on is null or e.ends_on >= $2::date) limit 1`, [JSON.stringify(provisional), startsOn]);
      if (duplicates.rowCount) throw new MasterError(409, 'Nama dan kelas tanpa NIS sudah ada pada tanggal mulai; periksa identitas sebelum impor.');
    }
    for (const row of rows) {
      const id = randomUUID();
      await client.query('insert into student (id, nis, name, nis_temporary) values ($1, $2, $3, $4)', [id, row.nis, row.name, row.nisTemporary]);
      await client.query('insert into class_enrollment (student_id, class_id, starts_on) values ($1, $2, $3)', [id, row.classId, startsOn]);
      await client.query('insert into student_audit (id, actor_id, student_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), userId, id, 'student_imported', {}, { ...row, startsOn, active: true }]);
    }
    return { imported: rows.length };
  });
}

export async function updateStudent(db: Pool, userId: string, studentId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    // Fields left out keep their stored value (see updateClass).
    if (input.name === undefined && input.active === undefined && input.nis === undefined) throw new MasterError(400, 'Tidak ada perubahan santri.');
    if (input.active !== undefined && typeof input.active !== 'boolean') throw new MasterError(400, 'Status tidak valid.');
    if (typeof input.nis === 'string' && input.nis.trim()) await client.query('lock table student in share row exclusive mode');
    const current = await client.query(`select name, active, nis, nis_temporary as "nisTemporary", inactive_reason as "inactiveReason", inactive_on::text as "inactiveOn"
      from student where id = $1 for update`, [studentId]);
    if (!current.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
    const before = current.rows[0];
    const name = input.name === undefined ? before.name as string : requiredText(input.name, 'Nama santri', 150);
    const active = input.active === undefined ? before.active as boolean : input.active as boolean;
    const exitGiven = input.inactiveReason !== undefined || input.inactiveOn !== undefined;
    if (exitGiven && active) throw new MasterError(400, 'Alasan lulus atau keluar hanya untuk santri yang dinonaktifkan.');
    if (exitGiven && !before.active && before.inactiveReason) throw new MasterError(409, 'Status lulus atau keluar santri ini sudah dicatat.');
    let exit: { inactiveReason: string | null; inactiveOn: string | null } = { inactiveReason: before.inactiveReason, inactiveOn: before.inactiveOn };
    let placement: Record<string, unknown> = {};
    // Deactivating, or recording the reason for a student made inactive before reasons existed.
    if (!active && (before.active || exitGiven)) {
      ({ placement, ...exit } = await recordExit(client, studentId, input));
    } else if (active && !before.active) {
      exit = { inactiveReason: null, inactiveOn: null };
      placement = await reopenPlacement(client, studentId, input);
    }
    if (input.nis !== undefined && typeof input.nis !== 'string') throw new MasterError(400, 'NIS tidak valid.');
    const nis = typeof input.nis === 'string' && input.nis.trim() ? requiredText(input.nis, 'NIS', 50) : before.nis;
    if (!before.nisTemporary && nis !== before.nis) throw new MasterError(400, 'NIS resmi tidak dapat diubah melalui formulir ini.');
    if (before.nisTemporary && nis !== before.nis && /^ID-SEMENTARA-/i.test(nis)) throw new MasterError(400, 'Masukkan NIS resmi, bukan ID sementara.');
    if (nis !== before.nis && (await client.query('select 1 from student where lower(nis)=lower($1) and id<>$2 limit 1', [nis, studentId])).rowCount) throw new MasterError(409, 'NIS sudah tersimpan.');
    const after = { name, active, nis, nisTemporary: before.nisTemporary && nis === before.nis, inactiveReason: exit.inactiveReason, inactiveOn: exit.inactiveOn };
    if (before.name !== after.name || before.active !== after.active || before.nis !== after.nis || before.inactiveReason !== after.inactiveReason) {
      await client.query('update student set name = $1, active = $2, nis = $3, nis_temporary = $4, inactive_reason = $5, inactive_on = $6 where id = $7',
        [name, active, nis, after.nisTemporary, after.inactiveReason, after.inactiveOn, studentId]);
      await client.query('insert into student_audit (id, actor_id, student_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), userId, studentId, 'student_updated', before, { ...after, ...placement }]);
    }
    return { id: studentId, ...after };
  });
}

const exitReasons = ['lulus', 'keluar'];

// A student who graduates or leaves keeps their history; their placement ends on that date so later lessons and report lists skip them.
async function recordExit(client: PoolClient, studentId: string, input: Record<string, unknown>) {
  if (typeof input.inactiveReason !== 'string' || !exitReasons.includes(input.inactiveReason)) throw new MasterError(400, 'Pilih alasan nonaktif: Lulus atau Keluar.');
  const inactiveOn = validDate(input.inactiveOn);
  if ((await client.query('select $1::date > current_date as future', [inactiveOn])).rows[0].future) throw new MasterError(400, 'Tanggal lulus atau keluar tidak boleh setelah hari ini.');
  const enrollments = (await client.query(`select class_id as "classId", starts_on::text as "startsOn", ends_on::text as "endsOn"
    from class_enrollment where student_id = $1 order by starts_on for update`, [studentId])).rows;
  if (enrollments.length && inactiveOn < enrollments[0].startsOn) throw new MasterError(400, 'Tanggal lulus atau keluar tidak boleh sebelum santri mulai di kelas.');
  if (enrollments.some(row => row.startsOn > inactiveOn)) throw new MasterError(409, 'Santri memiliki penempatan kelas setelah tanggal tersebut.');
  if ((await client.query(`select 1 from lesson_entry le join lesson_session ls on ls.id = le.session_id
    where le.student_id = $1 and ls.session_date > $2::date limit 1`, [studentId, inactiveOn])).rowCount)
    throw new MasterError(409, 'Santri sudah tercatat pada pertemuan setelah tanggal tersebut. Pilih tanggal pertemuan terakhirnya atau sesudahnya.');
  const open = enrollments.find(row => row.endsOn === null || row.endsOn >= inactiveOn);
  if (open) await client.query('update class_enrollment set ends_on = $1 where student_id = $2 and starts_on = $3::date', [inactiveOn, studentId, open.startsOn]);
  return { inactiveReason: input.inactiveReason as string, inactiveOn, placement: open ? { classId: open.classId, placementEndsOn: inactiveOn, previousEndsOn: open.endsOn } : {} };
}

// Lulus or Keluar inside a caller's transaction (kenaikan kelas): the same checks and audit as deactivating through updateStudent.
export async function exitStudent(client: PoolClient, userId: string, studentId: string, inactiveReason: string, inactiveOn: string, reason: string) {
  const current = await client.query(`select name, active, nis, nis_temporary as "nisTemporary", inactive_reason as "inactiveReason", inactive_on::text as "inactiveOn"
    from student where id = $1 for update`, [studentId]);
  if (!current.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
  const before = current.rows[0];
  if (!before.active) throw new MasterError(409, `${before.name} sudah nonaktif.`);
  const { placement, ...exit } = await recordExit(client, studentId, { inactiveReason, inactiveOn });
  await client.query('update student set active = false, inactive_reason = $1, inactive_on = $2 where id = $3', [exit.inactiveReason, exit.inactiveOn, studentId]);
  const after = { name: before.name, active: false, nis: before.nis, nisTemporary: before.nisTemporary, ...exit };
  await client.query('insert into student_audit (id, actor_id, student_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)',
    [randomUUID(), userId, studentId, 'student_updated', before, { ...after, ...placement, reason }]);
  return { id: studentId, ...after };
}

// A student whose placement was never ended returns in place; one who left needs a new placement after the last one.
async function reopenPlacement(client: PoolClient, studentId: string, input: Record<string, unknown>) {
  const enrollments = (await client.query('select ends_on::text as "endsOn" from class_enrollment where student_id = $1 for update', [studentId])).rows;
  if (enrollments.some(row => row.endsOn === null)) return {};
  if (input.classId === undefined || input.startsOn === undefined) throw new MasterError(400, 'Pilih kelas dan tanggal mulai untuk mengaktifkan kembali santri.');
  const classId = requiredText(input.classId, 'Kelas', 100);
  const startsOn = validDate(input.startsOn);
  await requireActiveClass(client, classId);
  if (enrollments.some(row => row.endsOn >= startsOn)) throw new MasterError(409, 'Tanggal mulai harus setelah penempatan terakhir santri berakhir.');
  await client.query('insert into class_enrollment (student_id, class_id, starts_on) values ($1,$2,$3)', [studentId, classId, startsOn]);
  return { classId, startsOn };
}

// Only a student with a single placement and no lessons, report cards, guardians or audit history may be erased.
export async function deleteStudent(db: Pool, userId: string, studentId: string) {
  return adminTransaction(db, userId, async client => {
    const student = await client.query('select name, nis, nis_temporary as "nisTemporary", active from student where id = $1 for update', [studentId]);
    if (!student.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
    const enrollments = await client.query('select class_id as "classId", starts_on::text as "startsOn" from class_enrollment where student_id = $1 for update', [studentId]);
    const history = await client.query(`select exists (select 1 from lesson_entry where student_id = $1)
      or exists (select 1 from report_card where student_id = $1) or exists (select 1 from guardian_student where student_id = $1)
      or exists (select 1 from student_audit where student_id = $1) or exists (select 1 from access_audit where target_id = $1) as used`, [studentId]);
    if (enrollments.rowCount !== 1 || history.rows[0].used) throw new MasterError(409, 'Santri sudah memiliki riwayat sehingga tidak dapat dihapus. Nonaktifkan santri ini.');
    await client.query('delete from class_enrollment where student_id = $1', [studentId]);
    await client.query('delete from student where id = $1', [studentId]);
    await client.query('insert into student_deletion_audit (id, actor_id, student_id, before_data) values ($1,$2,$3,$4)', [randomUUID(), userId, studentId, { ...student.rows[0], ...enrollments.rows[0] }]);
    return { id: studentId, deleted: true };
  });
}

export async function transferStudent(db: Pool, userId: string, studentId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    const classId = requiredText(input.classId, 'Kelas', 100);
    const startsOn = validDate(input.startsOn);
    await requireActiveClass(client, classId);
    return moveStudent(client, userId, studentId, classId, startsOn, transferReason(input.reason));
  });
}

export function transferReason(value: unknown): string | null {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) return null;
  return requiredText(value, 'Alasan pindah', 300);
}

// The placement on startsOn ends the day before and a new one starts in classId; history stays with the old class.
// fromClassId, when given, refuses a student who is not in that class on startsOn.
export async function moveStudent(client: PoolClient, userId: string, studentId: string, classId: string, startsOn: string, reason: string | null, fromClassId?: string) {
  const student = await client.query('select name from student where id = $1 for update', [studentId]);
  if (!student.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
  const old = await client.query(`select class_id as "classId", starts_on::text as "startsOn", ends_on::text as "endsOn"
    from class_enrollment where student_id = $1 and starts_on <= $2::date and (ends_on is null or ends_on >= $2::date) for update`, [studentId, startsOn]);
  if (old.rowCount !== 1) throw new MasterError(409, `${student.rows[0].name}: tidak ada penempatan tunggal pada tanggal tersebut.`);
  const before = old.rows[0];
  if (fromClassId && before.classId !== fromClassId) throw new MasterError(409, `${student.rows[0].name} tidak berada di kelas ini pada tanggal tersebut.`);
  if (before.startsOn === startsOn || before.classId === classId) throw new MasterError(400, 'Tanggal perpindahan atau kelas tujuan tidak valid.');
  await client.query('update class_enrollment set ends_on = $1::date - 1 where student_id = $2 and starts_on = $3::date', [startsOn, studentId, before.startsOn]);
  await client.query('insert into class_enrollment (student_id, class_id, starts_on, ends_on) values ($1,$2,$3,$4)', [studentId, classId, startsOn, before.endsOn]);
  const after = { classId, startsOn, endsOn: before.endsOn, ...(reason ? { reason } : {}) };
  await client.query('insert into student_audit (id, actor_id, student_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), userId, studentId, 'class_transferred', before, after]);
  return { id: studentId, ...after };
}
