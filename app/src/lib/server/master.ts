import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { parseStudentCsv } from '../operations';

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

export async function listClasses(db: Pool, userId: string) {
  const result = await db.query(`select c.id, c.name, c.active from school_class c
    join user_role r on r.user_id = $1 and r.enabled
    where r.role = 'admin' or (r.role = 'guru' and exists (
      select 1 from teacher_class t where t.user_id = r.user_id and t.class_id = c.id
    )) order by c.name, c.id`, [userId]);
  return result.rows;
}

export async function createClass(db: Pool, userId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    const name = requiredText(input.name, 'Nama kelas', 100);
    const id = randomUUID();
    await client.query('insert into school_class (id, name) values ($1, $2)', [id, name]);
    return { id, name };
  });
}

export async function updateClass(db: Pool, userId: string, classId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    // Fields left out keep their stored value, so a rename never undoes a concurrent status change and vice versa.
    if (input.name === undefined && input.active === undefined) throw new MasterError(400, 'Tidak ada perubahan kelas.');
    if (input.active !== undefined && typeof input.active !== 'boolean') throw new MasterError(400, 'Status kelas tidak valid.');
    const current = await client.query('select name, active from school_class where id = $1 for update', [classId]);
    if (!current.rowCount) throw new MasterError(404, 'Kelas tidak ditemukan.');
    const before = { name: current.rows[0].name as string, active: current.rows[0].active as boolean };
    const name = input.name === undefined ? before.name : requiredText(input.name, 'Nama kelas', 100);
    const after = { name, active: input.active === undefined ? before.active : input.active as boolean };
    if (name !== before.name && (await client.query('select 1 from school_class where name = $1 and id <> $2', [name, classId])).rowCount)
      throw new MasterError(409, 'Nama kelas sudah digunakan.');
    if (before.active && !after.active && (await client.query('select 1 from class_enrollment where class_id = $1 and (ends_on is null or ends_on >= current_date) limit 1', [classId])).rowCount)
      throw new MasterError(409, 'Kelas masih memiliki santri aktif. Pindahkan santri ke kelas lain sebelum menonaktifkan.');
    if (before.name !== after.name || before.active !== after.active) {
      await client.query('update school_class set name = $1, active = $2 where id = $3', [name, after.active, classId]);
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
  return adminTransaction(db, userId, async client => {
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
    return { id, nis, nisTemporary: temporary, name, classId, startsOn };
  });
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
    const current = await client.query('select name, active, nis, nis_temporary as "nisTemporary" from student where id = $1 for update', [studentId]);
    if (!current.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
    const before = current.rows[0];
    const name = input.name === undefined ? before.name as string : requiredText(input.name, 'Nama santri', 150);
    const active = input.active === undefined ? before.active as boolean : input.active as boolean;
    if (input.nis !== undefined && typeof input.nis !== 'string') throw new MasterError(400, 'NIS tidak valid.');
    const nis = typeof input.nis === 'string' && input.nis.trim() ? requiredText(input.nis, 'NIS', 50) : before.nis;
    if (!before.nisTemporary && nis !== before.nis) throw new MasterError(400, 'NIS resmi tidak dapat diubah melalui formulir ini.');
    if (before.nisTemporary && nis !== before.nis && /^ID-SEMENTARA-/i.test(nis)) throw new MasterError(400, 'Masukkan NIS resmi, bukan ID sementara.');
    if (nis !== before.nis && (await client.query('select 1 from student where lower(nis)=lower($1) and id<>$2 limit 1', [nis, studentId])).rowCount) throw new MasterError(409, 'NIS sudah tersimpan.');
    const after = { name, active, nis, nisTemporary: before.nisTemporary && nis === before.nis };
    if (before.name !== after.name || before.active !== after.active || before.nis !== after.nis) {
      await client.query('update student set name = $1, active = $2, nis = $3, nis_temporary = $4 where id = $5', [name, active, nis, after.nisTemporary, studentId]);
      await client.query('insert into student_audit (id, actor_id, student_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), userId, studentId, 'student_updated', before, after]);
    }
    return { id: studentId, ...after };
  });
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
    const student = await client.query('select id from student where id = $1 for update', [studentId]);
    if (!student.rowCount) throw new MasterError(404, 'Santri tidak ditemukan.');
    await requireActiveClass(client, classId);
    const old = await client.query(`select class_id as "classId", starts_on::text as "startsOn", ends_on::text as "endsOn"
      from class_enrollment where student_id = $1 and starts_on <= $2::date and (ends_on is null or ends_on >= $2::date) for update`, [studentId, startsOn]);
    if (old.rowCount !== 1) throw new MasterError(409, 'Tidak ada penempatan tunggal pada tanggal tersebut.');
    const before = old.rows[0];
    if (before.startsOn === startsOn || before.classId === classId) throw new MasterError(400, 'Tanggal perpindahan atau kelas tujuan tidak valid.');
    await client.query('update class_enrollment set ends_on = $1::date - 1 where student_id = $2 and starts_on = $3::date', [startsOn, studentId, before.startsOn]);
    await client.query('insert into class_enrollment (student_id, class_id, starts_on, ends_on) values ($1,$2,$3,$4)', [studentId, classId, startsOn, before.endsOn]);
    const after = { classId, startsOn, endsOn: before.endsOn };
    await client.query('insert into student_audit (id, actor_id, student_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), userId, studentId, 'class_transferred', before, after]);
    return { id: studentId, ...after };
  });
}
