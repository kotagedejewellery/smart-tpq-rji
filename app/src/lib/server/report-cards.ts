import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { calculateReport, isLegacyReport, parseReportScores, reportComponents } from '../report-scoring';
import { MasterError, requiredText } from './master';
import { authorizeClass } from './lessons';
import { mudirOn, signaturePlace } from './mudir';
import { recordDeletion, requireCurrentVersion, requireDraftOwner, takeAuditTrail } from './deletion';

const fields = `id, student_id as "studentId", class_id as "classId", student_name as "studentName", student_nis as "studentNis", class_name as "className",
  school_year as "schoolYear", semester, period_id as "periodId", period_start::text as "periodStart", period_end::text as "periodEnd", revision, version, state,
  components, scores, jilid, memorization, advice, return_reason as "returnReason", average_tenths as "averageTenths", grade, attendance,
  approved_by as "approvedBy", created_by as "createdBy", coalesce((select a.after_data->>'approvedByName' from report_card_audit a
    where a.report_id=report_card.id and a.action='approved' order by a.created_at desc, a.id desc limit 1),
    (select name from "user" where id = report_card.approved_by)) as "approvedByName", approved_at as "approvedAt", mudir_name as "mudirName", homeroom_name as "homeroomName", verification_token as "verificationToken"`;

async function transaction<T>(db: Pool, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try { await client.query('begin'); const result = await fn(client); await client.query('commit'); return result; }
  catch (err) { await client.query('rollback'); if (typeof err === 'object' && err !== null && 'code' in err && err.code === '23505') throw new MasterError(409, 'Rapor atau revisi aktif sudah ada.'); throw err; }
  finally { client.release(); }
}

async function readReport(client: PoolClient, id: string, lock = false) {
  const result = await client.query(`select ${fields} from report_card where id = $1${lock ? ' for update' : ''}`, [id]);
  if (!result.rowCount) throw new MasterError(404, 'Rapor tidak ditemukan.');
  return result.rows[0];
}

async function authorizeRead(client: PoolClient, actorId: string, report: { classId: string; studentId: string; state: string }) {
  const actor = await client.query('select role from user_role where user_id = $1 and enabled for share', [actorId]);
  if (actor.rows[0]?.role === 'wali') {
    if (report.state !== 'approved') throw new MasterError(403, 'Akses ditolak.');
    const linked = await client.query('select 1 from guardian_student where user_id = $1 and student_id = $2 for share', [actorId, report.studentId]);
    if (!linked.rowCount) throw new MasterError(403, 'Akses ditolak.');
    return 'wali';
  }
  await authorizeClass(client, actorId, report.classId);
  return actor.rows[0]?.role as string;
}

async function audit(client: PoolClient, actorId: string, reportId: string, action: string, before: unknown, after: unknown) {
  await client.query('insert into report_card_audit (id, report_id, actor_id, action, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), reportId, actorId, action, before == null ? null : JSON.stringify(before), JSON.stringify(after)]);
}

export async function listReportCards(db: Pool, actorId: string, studentId: string) {
  const result = await db.query(`select r.id, r.student_name as "studentName", r.class_name as "className", r.school_year as "schoolYear", r.semester,
    r.revision, r.state, r.version, r.average_tenths as "averageTenths", r.grade
    from report_card r join user_role u on u.user_id = $1 and u.enabled where r.student_id = $2 and (
      u.role = 'admin' or (u.role = 'guru' and exists (select 1 from teacher_class t where t.user_id = u.user_id and t.class_id = r.class_id))
      or (u.role = 'wali' and r.state = 'approved' and exists (select 1 from guardian_student g where g.user_id = u.user_id and g.student_id = r.student_id)
        and not exists (select 1 from report_card newer where newer.student_id = r.student_id and newer.school_year = r.school_year and newer.semester = r.semester and newer.state = 'approved' and newer.revision > r.revision))
    ) order by r.school_year desc, r.semester desc, r.revision desc`, [actorId, studentId]);
  return result.rows;
}

// QR verifikasi (public, no session): the identity of an approved rapor by its random token, and whether a later approved
// revision replaced it. No scores per materi, advice or ids leave this function. Unknown, malformed or unapproved: null.
export async function verifyReportCard(db: Pool, token: string) {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const found = await db.query(`select r.student_name as "studentName", r.student_nis as "studentNis", r.class_name as "className",
      r.school_year as "schoolYear", r.semester, r.revision, r.average_tenths as "averageTenths", r.grade, r.approved_at as "approvedAt", r.mudir_name as "mudirName",
      coalesce((select a.after_data->>'approvedByName' from report_card_audit a where a.report_id=r.id and a.action='approved' order by a.created_at desc, a.id desc limit 1),
        (select name from "user" where id = r.approved_by)) as "approvedByName",
      latest.revision as "latestRevision", latest.approved_at as "latestApprovedAt"
    from report_card r cross join lateral (select n.revision, n.approved_at from report_card n where n.student_id = r.student_id and n.school_year = r.school_year
      and n.semester = r.semester and n.state = 'approved' order by n.revision desc limit 1) latest
    where r.verification_token = $1 and r.state = 'approved'`, [token]);
  if (!found.rowCount) return null;
  const row = found.rows[0];
  return { ...row, current: row.revision === row.latestRevision };
}

export async function getReportCard(db: Pool, actorId: string, id: string) {
  return transaction(db, async client => {
    const report = await readReport(client, id); const role = await authorizeRead(client, actorId, report);
    return withReferences(client, report, role !== 'wali');
  });
}

// What the printed rapor shows besides the stored rapor, read live and never stored. "Rata-rata kelas" goes to admin and guru
// only (withAverages false for a wali): in a small class it would reveal another child's scores.
async function withReferences<T extends Record<string, any>>(client: PoolClient, report: T, withAverages = true) {
  // Reference for the Akhlak scores: the semester's daily adab of the student, counted like rapor attendance
  // (sent meetings in every class).
  const tally = await client.query(`select count(*) filter (where e.adab = 'Baik')::int as baik,
    count(*) filter (where e.adab in ('Baik', 'Tidak baik'))::int as dinilai
    from lesson_entry e join lesson_session l on l.id = e.session_id
    where e.student_id = $1 and e.attendance = 'Hadir' and l.state = 'submitted' and l.session_date >= $2::date and l.session_date <= $3::date`,
    [report.studentId, report.periodStart, report.periodEnd]);
  const base = { ...report, adabTally: tally.rows[0] as { baik: number; dinilai: number }, signaturePlace: await signaturePlace(client) };
  if (!withAverages) return base as typeof base & { classAverages?: Record<string, number> };
  // "Rata-rata kelas": per component, the mean of the latest approved rapor of the same class and semester.
  const averages = await client.query(`with latest as (
      select distinct on (student_id) scores from report_card where class_id=$1 and school_year=$2 and semester=$3 and state='approved'
      order by student_id, revision desc)
    select key, round(avg(value::numeric))::int as average from latest, jsonb_each_text(latest.scores) group by key`,
    [report.classId, report.schoolYear, report.semester]);
  const classAverages = Object.fromEntries(averages.rows.map(row => [row.key, row.average])) as Record<string, number>;
  return { ...base, classAverages } as typeof base & { classAverages?: Record<string, number> };
}

// Cetak rapor massal: the latest approved revision of each santri of the class and semester (as the single print shows it),
// by name, and the santri placed there without an approved rapor (state of their latest rapor, null when none). Admin, or a
// teacher of the class.
export async function classReportPrint(db: Pool, actorId: string, classId: string, periodId: string) {
  return transaction(db, async client => {
    await client.query('set transaction isolation level repeatable read');
    await authorizeClass(client, actorId, classId);
    const context = await client.query(`select c.name as "className", p.school_year as "schoolYear", p.semester, p.ends_on::text as "endsOn"
      from school_class c cross join academic_period p where c.id=$1 and p.id=$2`, [classId, periodId]);
    if (!context.rowCount) throw new MasterError(400, 'Kelas atau periode tidak ditemukan.');
    const { className, schoolYear, semester, endsOn } = context.rows[0];
    const approved = await client.query(`select distinct on (student_id) id, student_name from report_card
      where class_id=$1 and school_year=$2 and semester=$3 and state='approved' order by student_id, revision desc`, [classId, schoolYear, semester]);
    const ids = approved.rows.sort((a, b) => a.student_name.localeCompare(b.student_name, 'id') || a.id.localeCompare(b.id)).map(row => row.id as string);
    const reports = [];
    for (const id of ids) reports.push(await withReferences(client, await readReport(client, id)));
    const pending = await client.query(`with latest as (
        select distinct on (student_id) student_id, state from report_card where class_id=$1 and school_year=$2 and semester=$3 order by student_id, revision desc)
      select s.id as "studentId", s.name as "studentName", l.state from class_enrollment e join student s on s.id = e.student_id
      left join latest l on l.student_id = s.id
      where e.class_id=$1 and e.starts_on <= $4::date and (e.ends_on is null or e.ends_on >= $4::date)
        and not exists (select 1 from report_card r where r.student_id = s.id and r.class_id=$1 and r.school_year=$2 and r.semester=$3 and r.state='approved')
      order by s.name, s.id`, [classId, schoolYear, semester, endsOn]);
    return { classId, periodId, className, schoolYear, semester, reports, pending: pending.rows };
  });
}

export async function classReportCards(db: Pool, actorId: string, classId: string, periodId: string, offset = 0) {
  if (!Number.isInteger(offset) || offset < 0 || offset > 100000) throw new MasterError(400, 'Halaman tidak valid.');
  return transaction(db, async client => {
    await client.query('set transaction isolation level repeatable read');
    await authorizeClass(client, actorId, classId);
    const context = await client.query(`select c.name as "className", p.school_year as "schoolYear", p.semester,
      p.ends_on::text as "endsOn" from school_class c cross join academic_period p where c.id=$1 and p.id=$2`, [classId, periodId]);
    if (!context.rowCount) throw new MasterError(400, 'Kelas atau periode tidak ditemukan.');
    const { schoolYear, semester, endsOn } = context.rows[0];
    const params = [classId, schoolYear, semester, endsOn];
    const scope = `with latest as (
      select distinct on (student_id) * from report_card
      where class_id=$1 and school_year=$2 and semester=$3 order by student_id, revision desc
    ), roster as (
      select student_id from class_enrollment where class_id=$1 and starts_on <= $4::date and (ends_on is null or ends_on >= $4::date)
      union select student_id from latest
    ), elsewhere as (
      select distinct on (student_id) student_id,id,class_id from report_card
      where class_id<>$1 and school_year=$2 and semester=$3 order by student_id,revision desc
    )`;
    const totals = await client.query(`${scope} select count(*)::int as total,
      count(*) filter(where l.state='draft')::int as draft,
      count(*) filter(where l.state='returned')::int as returned,
      count(*) filter(where l.state='submitted')::int as submitted,
      count(*) filter(where l.state='approved')::int as approved,
      count(*) filter(where l.id is null and o.id is null)::int as missing,
      count(*) filter(where l.id is null and o.id is not null)::int as elsewhere,
      count(*) filter(where l.state='approved' and l.grade='A')::int as "A",
      count(*) filter(where l.state='approved' and l.grade='B')::int as "B",
      count(*) filter(where l.state='approved' and l.grade='C')::int as "C",
      count(*) filter(where l.state='approved' and l.grade='D')::int as "D"
      from roster r left join latest l on l.student_id=r.student_id left join elsewhere o on o.student_id=r.student_id`, params);
    const items = await client.query(`${scope} select s.id as "studentId", coalesce(l.student_name,s.name) as "studentName",
      coalesce(l.student_nis,s.nis) as "studentNis", l.id, l.version, l.revision, l.state, l.scores,
      l.jilid, l.memorization, l.advice, l.average_tenths as "averageTenths", l.grade,
      (l.id is null and o.id is not null) as "otherReportExists",
      case when l.id is null and (exists(select 1 from user_role where user_id=$6 and enabled and role='admin')
        or exists(select 1 from teacher_class where user_id=$6 and class_id=o.class_id)) then o.id end as "otherReportId"
      from roster r join student s on s.id=r.student_id left join latest l on l.student_id=s.id left join elsewhere o on o.student_id=s.id
      order by coalesce(l.student_name,s.name), s.id limit 25 offset $5`, [...params,offset,actorId]);
    return {classId,periodId,...context.rows[0],offset,limit:25,summary:totals.rows[0],items:items.rows};
  });
}

export async function createReportCard(db: Pool, actorId: string, input: Record<string, unknown>) {
  return transaction(db, async client => {
    const studentId = requiredText(input.studentId, 'Santri', 100);
    const periodId = requiredText(input.periodId, 'Periode', 100);
    const period = await client.query('select school_year as "schoolYear", semester, starts_on::text as "startsOn", ends_on::text as "endsOn" from academic_period where id=$1 for share', [periodId]);
    if (!period.rowCount) throw new MasterError(400, 'Periode tidak ditemukan.');
    const { schoolYear: year, semester, startsOn: start, endsOn: end } = period.rows[0];
    const target = await client.query(`select s.id, s.name, s.nis, c.id as "classId", c.name as "className"
      from student s join class_enrollment e on e.student_id = s.id join school_class c on c.id = e.class_id
      where s.id = $1 and e.starts_on <= $2::date and (e.ends_on is null or e.ends_on >= $2::date) for share of s,e,c`, [studentId, end]);
    if (target.rowCount !== 1) throw new MasterError(400, 'Santri tidak memiliki satu kelas pada tanggal akhir periode.');
    const student = target.rows[0];
    await authorizeClass(client, actorId, student.classId);
    const prior = await client.query('select 1 from report_card where student_id = $1 and school_year = $2 and semester = $3', [studentId, year, semester]);
    if (prior.rowCount) throw new MasterError(409, 'Rapor sudah ada; gunakan revisi untuk rapor yang telah disahkan.');
    const id = randomUUID();
    await client.query(`insert into report_card (id, student_id, class_id, student_name, student_nis, class_name, school_year, semester, period_start, period_end, period_id, revision, state, components, created_by)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,1,'draft',$12,$13)`, [id, studentId, student.classId, student.name, student.nis, student.className, year, semester, start, end, periodId, JSON.stringify(reportComponents), actorId]);
    const report = await readReport(client, id);
    await audit(client, actorId, id, 'created', null, report);
    return report;
  });
}

export async function saveReportCard(db: Pool, actorId: string, id: string, input: Record<string, unknown>) {
  return transaction(db, async client => {
    const before = await readReport(client, id, true);
    await authorizeClass(client, actorId, before.classId);
    if (!['draft', 'returned'].includes(before.state)) throw new MasterError(409, 'Rapor tidak dapat diubah pada status ini.');
    if (!Number.isInteger(input.version) || input.version !== before.version) throw new MasterError(409, 'Data berubah. Muat ulang sebelum menyimpan.');
    const scores = parseReportScores(input.scores, before.components);
    if (!scores) throw new MasterError(400, 'Nilai harus 0 sampai 100 dengan paling banyak dua angka desimal.');
    const optional = (value: unknown) => value == null || value === '' ? '' : requiredText(value, 'Catatan', 2000);
    const memorization = optional(input.memorization), advice = optional(input.advice);
    const jilid = input.jilid === undefined ? before.jilid : input.jilid === null || input.jilid === '' ? '' : requiredText(input.jilid, 'Jilid', 50);
    await client.query('update report_card set scores=$1, memorization=$2, advice=$3, jilid=$4, average_tenths=null, grade=null, version=version+1, updated_at=now() where id=$5', [JSON.stringify(scores), memorization, advice, jilid, id]);
    const after = await readReport(client, id);
    await audit(client, actorId, id, 'saved', before, after);
    return after;
  });
}

// Only never-submitted drafts (including abandoned revision drafts) can be deleted; see deleteLessonDraft.
export async function deleteReportDraft(db: Pool, actorId: string, id: string, version: unknown) {
  return transaction(db, async client => {
    const report = await readReport(client, id, true);
    requireDraftOwner(await authorizeClass(client, actorId, report.classId), actorId, report.createdBy);
    if (report.state !== 'draft') throw new MasterError(409, 'Hanya rapor berstatus draf yang dapat dihapus.');
    requireCurrentVersion(version, report.version);
    const audit = await takeAuditTrail(client, 'report', id);
    await client.query('delete from report_card where id = $1', [id]);
    await recordDeletion(client, actorId, 'report', id, `${report.studentName} - ${report.schoolYear} - Semester ${report.semester} - Revisi ${report.revision}`, { report, audit });
    return { id, deleted: true };
  });
}

export async function submitReportCard(db: Pool, actorId: string, id: string, version: unknown) {
  return transaction(db, async client => {
    const before = await readReport(client, id, true);
    await authorizeClass(client, actorId, before.classId);
    if (!['draft', 'returned'].includes(before.state)) throw new MasterError(409, 'Rapor tidak dapat diajukan pada status ini.');
    if (!Number.isInteger(version) || version !== before.version) throw new MasterError(409, 'Data berubah. Muat ulang sebelum mengajukan.');
    const result = calculateReport(before.scores, before.components);
    if (!result) throw new MasterError(400, isLegacyReport(before.components) ? 'Semua 17 komponen nilai harus diisi.' : 'Semua nilai Materi Pokok dan Akhlak harus diisi. Materi Penunjang boleh dikosongkan.');
    await client.query("update report_card set state='submitted', average_tenths=$1, grade=$2, return_reason=null, version=version+1, updated_at=now() where id=$3", [result.averageTenths, result.grade, id]);
    const after = await readReport(client, id);
    await audit(client, actorId, id, 'submitted', before, after);
    return after;
  });
}

export async function returnReportCard(db: Pool, actorId: string, id: string, version: unknown, reasonValue: unknown) {
  return transaction(db, async client => {
    const before = await readReport(client, id, true);
    const actor = await client.query('select role from user_role where user_id=$1 and enabled for share', [actorId]);
    if (actor.rows[0]?.role !== 'admin') throw new MasterError(403, 'Akses ditolak.');
    if (before.state !== 'submitted' || version !== before.version || !Number.isInteger(version)) throw new MasterError(409, 'Status atau versi rapor berubah.');
    const reason = requiredText(reasonValue, 'Alasan pengembalian', 1000);
    await client.query("update report_card set state='returned', return_reason=$1, version=version+1, updated_at=now() where id=$2", [reason, id]);
    const after = await readReport(client, id);
    await audit(client, actorId, id, 'returned', before, after);
    return after;
  });
}

export async function approveReportCard(db: Pool, actorId: string, id: string, version: unknown) {
  return transaction(db, async client => {
    await client.query('set transaction isolation level repeatable read');
    const before = await readReport(client, id, true);
    const actor = await client.query('select role from user_role where user_id=$1 and enabled for share', [actorId]);
    if (actor.rows[0]?.role !== 'admin') throw new MasterError(403, 'Akses ditolak.');
    if (before.state !== 'submitted' || !Number.isInteger(version) || version !== before.version) throw new MasterError(409, 'Status atau versi rapor berubah.');
    const result = calculateReport(before.scores, before.components);
    if (!result || result.averageTenths !== before.averageTenths || result.grade !== before.grade) throw new MasterError(409, 'Nilai rapor tidak konsisten.');
    const counts = await client.query(`select count(*) filter (where e.attendance='Hadir')::int as hadir,
      count(*) filter (where e.attendance='Izin')::int as izin, count(*) filter (where e.attendance='Sakit')::int as sakit,
      count(*) filter (where e.attendance='Alpa')::int as alpa from lesson_entry e join lesson_session l on l.id=e.session_id
      where e.student_id=$1 and l.state='submitted' and l.session_date >= $2::date and l.session_date <= $3::date`, [before.studentId, before.periodStart, before.periodEnd]);
    const attendance = counts.rows[0];
    const total = attendance.hadir + attendance.izin + attendance.sakit + attendance.alpa;
    attendance.total = total;
    attendance.percent = total ? Math.round(100 * attendance.hadir / total) : null;
    // The rapor prints absences in days (Sakit, Izin, Alpa): two meetings on one day are one day.
    const days = await client.query(`select count(distinct l.session_date) filter (where e.attendance='Izin')::int as izin,
      count(distinct l.session_date) filter (where e.attendance='Sakit')::int as sakit, count(distinct l.session_date) filter (where e.attendance='Alpa')::int as alpa
      from lesson_entry e join lesson_session l on l.id=e.session_id
      where e.student_id=$1 and l.state='submitted' and l.session_date >= $2::date and l.session_date <= $3::date`, [before.studentId, before.periodStart, before.periodEnd]);
    attendance.days = days.rows[0];
    // The wali kelas set on the class on the approval day, if still a teacher of it, stays on the rapor.
    const homeroom = (await client.query(`select u.name from school_class c join "user" u on u.id = c.homeroom_teacher_id
      join teacher_class t on t.user_id = c.homeroom_teacher_id and t.class_id = c.id where c.id = $1`, [before.classId])).rows[0]?.name ?? null;
    // The mudir in office on the approval day is kept on the rapor, like the approver's name.
    const mudir = (await mudirOn(client))?.name ?? null;
    await client.query("update report_card set state='approved', attendance=$1, approved_by=$2, approved_at=now(), mudir_name=$4, homeroom_name=$5, version=version+1, updated_at=now() where id=$3", [JSON.stringify(attendance), actorId, id, mudir, homeroom]);
    const after = await readReport(client, id);
    await audit(client, actorId, id, 'approved', before, after);
    return after;
  });
}

export async function reviseReportCard(db: Pool, actorId: string, id: string) {
  return transaction(db, async client => {
    const original = await readReport(client, id, true);
    await authorizeClass(client, actorId, original.classId);
    if (original.state !== 'approved') throw new MasterError(409, 'Hanya rapor yang telah disahkan dapat direvisi.');
    const latest = await client.query('select max(revision)::int as revision from report_card where student_id=$1 and school_year=$2 and semester=$3', [original.studentId, original.schoolYear, original.semester]);
    if (latest.rows[0].revision !== original.revision) throw new MasterError(409, 'Gunakan versi terbaru untuk membuat revisi.');
    const current = await client.query('select nis, nis_temporary from student where id=$1 for share', [original.studentId]);
    const studentNis = current.rows[0] && !current.rows[0].nis_temporary ? current.rows[0].nis : original.studentNis;
    const nextId = randomUUID();
    await client.query(`insert into report_card (id,student_id,class_id,student_name,student_nis,class_name,school_year,semester,period_start,period_end,period_id,revision,state,components,scores,memorization,advice,created_by,jilid)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'draft',$13,$14,$15,$16,$17,$18)`, [nextId, original.studentId, original.classId, original.studentName, studentNis, original.className, original.schoolYear, original.semester, original.periodStart, original.periodEnd, original.periodId, original.revision + 1, JSON.stringify(original.components), JSON.stringify(original.scores), original.memorization, original.advice, actorId, original.jilid]);
    const after = await readReport(client, nextId);
    await audit(client, actorId, nextId, 'revised', original, after);
    return after;
  });
}
