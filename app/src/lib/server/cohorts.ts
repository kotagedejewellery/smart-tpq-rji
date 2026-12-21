import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { adminTransaction, MasterError, moveStudent, requireActiveClass, requiredText, transferReason, validDate } from './master';
import { parseCsvRows } from '../operations';
import { cohortColors } from '../schedule-colors';

export const MAX_PLACEMENT_CSV = 200_000;
const MAX_ROWS = 500;
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
// Omitted keeps the current color; null or '' clears it.
function cohortColor(value: unknown): string | null {
  if (value === null || value === '') return null;
  if (typeof value !== 'string' || !(value in cohortColors)) throw new MasterError(400, 'Warna angkatan tidak valid.');
  return value;
}

// Angkatan (cohort) management is admin only; teachers reach their classes through listClasses.
export async function listCohorts(db: Pool, userId: string) {
  return adminTransaction(db, userId, async client => (await client.query(`select h.id, h.name, h.color,
      (select count(*)::int from school_class c where c.cohort_id = h.id) as "classCount"
    from cohort h order by h.name, h.id`)).rows);
}

export async function createCohort(db: Pool, userId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    const name = requiredText(input.name, 'Nama angkatan', 100);
    const color = input.color === undefined ? null : cohortColor(input.color);
    if ((await client.query('select 1 from cohort where lower(name) = lower($1)', [name])).rowCount) throw new MasterError(409, 'Nama angkatan sudah digunakan.');
    const id = randomUUID();
    await client.query('insert into cohort (id, name, color) values ($1, $2, $3)', [id, name, color]);
    await client.query('insert into cohort_audit (id, actor_id, cohort_id, action, before_data, after_data) values ($1,$2,$3,$4,null,$5)', [randomUUID(), userId, id, 'cohort_created', { name, color }]);
    return { id, name, color };
  });
}

export async function updateCohort(db: Pool, userId: string, cohortId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    const current = await client.query('select name, color from cohort where id = $1 for update', [cohortId]);
    if (!current.rowCount) throw new MasterError(404, 'Angkatan tidak ditemukan.');
    const name = requiredText(input.name, 'Nama angkatan', 100);
    const color = input.color === undefined ? current.rows[0].color : cohortColor(input.color);
    if (name === current.rows[0].name && color === current.rows[0].color) return { id: cohortId, name, color };
    if ((await client.query('select 1 from cohort where lower(name) = lower($1) and id <> $2', [name, cohortId])).rowCount) throw new MasterError(409, 'Nama angkatan sudah digunakan.');
    await client.query('update cohort set name = $1, color = $2 where id = $3', [name, color, cohortId]);
    await client.query('insert into cohort_audit (id, actor_id, cohort_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), userId, cohortId, 'cohort_updated', current.rows[0], { name, color }]);
    return { id: cohortId, name, color };
  });
}

// Only an empty angkatan may be deleted; classes keep their history, so they are moved out first.
export async function deleteCohort(db: Pool, userId: string, cohortId: string) {
  return adminTransaction(db, userId, async client => {
    const current = await client.query('select name from cohort where id = $1 for update', [cohortId]);
    if (!current.rowCount) throw new MasterError(404, 'Angkatan tidak ditemukan.');
    if ((await client.query('select 1 from school_class where cohort_id = $1 limit 1', [cohortId])).rowCount) throw new MasterError(409, 'Angkatan masih berisi kelas. Pindahkan kelas ke angkatan lain sebelum menghapus.');
    await client.query('delete from cohort where id = $1', [cohortId]);
    await client.query('insert into cohort_audit (id, actor_id, cohort_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,null)', [randomUUID(), userId, cohortId, 'cohort_deleted', current.rows[0]]);
    return { id: cohortId, deleted: true };
  });
}

// Students placed in the class today, with gender and father's name for "bin/binti <ayah>". Admin, or a teacher
// assigned to the class (who may already read these students' biodata). Anyone else gets "not found".
export async function classRoster(db: Pool, userId: string, classId: string) {
  const cls = await db.query(`select c.id, c.name, c.active, c.jilid, h.id as "cohortId", h.name as "cohortName",
      coalesce((select array_agg(concat_ws(' ', case tp.gender when 'L' then 'Ustadz' when 'P' then 'Ustadzah' end, u.name) order by u.name)
        from teacher_class t join "user" u on u.id = t.user_id left join teacher_profile tp on tp.user_id = t.user_id
        join user_role tr on tr.user_id = t.user_id and tr.enabled where t.class_id = c.id), '{}') as teachers,
      (select concat_ws(' ', case tp.gender when 'L' then 'Ustadz' when 'P' then 'Ustadzah' end, u.name) from "user" u
        left join teacher_profile tp on tp.user_id = u.id where u.id = c.homeroom_teacher_id) as "homeroomName"
    from school_class c left join cohort h on h.id = c.cohort_id
    join user_role r on r.user_id = $1 and r.enabled
    where c.id = $2 and (r.role = 'admin' or (r.role = 'guru' and exists (select 1 from teacher_class t where t.user_id = r.user_id and t.class_id = c.id)))`, [userId, classId]);
  if (!cls.rowCount) throw new MasterError(404, 'Kelas tidak ditemukan.');
  const students = await db.query(`select s.id, s.nis, s.nis_temporary as "nisTemporary", s.name, s.active,
      s.inactive_reason as "inactiveReason", s.inactive_on::text as "inactiveOn", p.gender, p.father_name as "fatherName"
    from class_enrollment e join student s on s.id = e.student_id left join student_profile p on p.student_id = s.id
    where e.class_id = $1 and e.starts_on <= current_date and (e.ends_on is null or e.ends_on >= current_date)
    order by s.name, s.id`, [classId]);
  const row = cls.rows[0];
  return { class: row, students: students.rows.map(s => ({ ...s, classId: row.id, className: row.name })) };
}

function moveInput(input: Record<string, unknown>) {
  const classId = requiredText(input.classId, 'Kelas tujuan', 100);
  const startsOn = validDate(input.startsOn);
  return { classId, startsOn, reason: transferReason(input.reason) };
}

// Selected students of one class move together: any refusal rolls back every move.
export async function moveStudents(db: Pool, userId: string, fromClassId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    const ids = input.studentIds;
    if (!Array.isArray(ids) || !ids.length || ids.length > 200 || ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length)
      throw new MasterError(400, 'Pilih santri yang akan dipindahkan.');
    const { classId, startsOn, reason } = moveInput(input);
    if (classId === fromClassId) throw new MasterError(400, 'Pilih kelas tujuan yang berbeda.');
    await requireActiveClass(client, classId);
    for (const id of ids as string[]) await moveStudent(client, userId, id, classId, startsOn, reason, fromClassId);
    return { moved: ids.length };
  });
}

// CSV "NIS,Kelas": each student moves to the named class on startsOn. Preview (confirmed !== true) writes nothing;
// a student already in that class is skipped; saving is all-or-nothing and refused while any issue remains.
export async function importPlacements(db: Pool, userId: string, input: Record<string, unknown>) {
  return adminTransaction(db, userId, async client => {
    if (typeof input.csv !== 'string' || !input.csv.trim() || input.csv.length > MAX_PLACEMENT_CSV) throw new MasterError(400, 'Berkas CSV tidak valid atau terlalu besar.');
    const startsOn = validDate(input.startsOn);
    const reason = transferReason(input.reason);
    const parsed = parseCsvRows(input.csv);
    if ('error' in parsed) throw new MasterError(400, parsed.error);
    const [header = [], ...body] = parsed.rows;
    const columns = header.map(norm);
    const nisAt = columns.indexOf('nis'), classAt = columns.indexOf('kelas');
    if (nisAt < 0 || classAt < 0 || columns.length !== 2) throw new MasterError(400, 'Header harus tepat berisi kolom NIS dan Kelas.');
    const lines = body.map((cells, index) => ({ line: index + 2, cells })).filter(row => row.cells.some(c => c.trim()));
    if (!lines.length) throw new MasterError(400, 'Berkas tidak berisi data santri.');
    if (lines.length > MAX_ROWS) throw new MasterError(400, 'Berkas maksimal 500 santri.');
    const classes = (await client.query('select id, name, active from school_class')).rows;
    const issues: string[] = [], plan: { id: string; nis: string; name: string; from: string; to: string; toId: string; line: number }[] = [];
    let skipped = 0;
    const seen = new Set<string>();
    for (const { line, cells } of lines) {
      if (cells.length !== 2) { issues.push(`Baris ${line}: jumlah kolom tidak sesuai header.`); continue; }
      const nis = cells[nisAt].trim(), className = cells[classAt].trim();
      if (!nis) { issues.push(`Baris ${line}: NIS kosong.`); continue; }
      if (seen.has(nis.toLowerCase())) { issues.push(`Baris ${line}: NIS ${nis} duplikat dalam berkas.`); continue; }
      seen.add(nis.toLowerCase());
      const student = (await client.query(`select s.id, s.name, c.id as "classId", c.name as "className"
        from student s left join class_enrollment e on e.student_id = s.id and e.starts_on <= $2::date and (e.ends_on is null or e.ends_on >= $2::date)
        left join school_class c on c.id = e.class_id where lower(s.nis) = lower($1)`, [nis, startsOn])).rows;
      if (!student.length) { issues.push(`Baris ${line}: NIS ${nis} tidak ditemukan.`); continue; }
      const target = classes.find(c => norm(c.name) === norm(className));
      if (!target) { issues.push(`Baris ${line} (NIS ${nis}): kelas ${className || '(kosong)'} tidak ditemukan.`); continue; }
      if (!target.active) { issues.push(`Baris ${line} (NIS ${nis}): kelas ${target.name} nonaktif.`); continue; }
      const current = student[0];
      if (student.length !== 1 || !current.classId) { issues.push(`Baris ${line} (NIS ${nis}): ${current.name} tidak memiliki penempatan tunggal pada tanggal tersebut.`); continue; }
      if (current.classId === target.id) { skipped++; continue; }
      plan.push({ id: current.id, nis, name: current.name, from: current.className, to: target.name, toId: target.id, line });
    }
    if (input.confirmed !== true) return { issues, moves: plan.length, skipped, rows: plan.map(({ nis, name, from, to }) => ({ nis, name, from, to })) };
    if (issues.length) throw new MasterError(400, `${issues[0]}${issues.length > 1 ? ` (dan ${issues.length - 1} masalah lain)` : ''} Tidak ada penempatan yang disimpan.`);
    if (!plan.length) throw new MasterError(409, 'Semua santri sudah berada di kelas tujuan.');
    for (const row of plan) await moveStudent(client, userId, row.id, row.toId, startsOn, reason);
    return { moved: plan.length, skipped };
  });
}
