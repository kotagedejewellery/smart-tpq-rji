import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { jakartaToday, MasterError, requireActiveClass, requiredText, validDate } from './master';
import { MIN_MEETINGS, rankStudents, type StandingCounts } from '../class-standings';
import { recordDeletion, requireCurrentVersion, requireDraftOwner, takeAuditTrail } from './deletion';
import { holidayOn } from './holidays';

type Entry = { studentId: string; attendance: string | null; jilid: string | null; page: number | null; fluency: string | null; adab: string | null; note: string | null };

// Returns the actor's role so callers can apply role rules without querying it again.
export async function authorizeClass(client: PoolClient, actorId: string, classId: string): Promise<'admin' | 'guru'> {
  const role = await client.query('select role from user_role where user_id = $1 and enabled for share', [actorId]);
  if (role.rows[0]?.role === 'admin') return 'admin';
  if (role.rows[0]?.role === 'guru') {
    const assignment = await client.query('select 1 from teacher_class where user_id = $1 and class_id = $2 for share', [actorId, classId]);
    if (assignment.rowCount) return 'guru';
  }
  throw new MasterError(403, 'Akses ditolak.');
}

async function transaction<T>(db: Pool, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try { await client.query('begin'); const value = await fn(client); await client.query('commit'); return value; }
  catch (err) {
    await client.query('rollback');
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === '23505') throw new MasterError(409, 'Pertemuan sudah ada.');
    throw err;
  } finally { client.release(); }
}

async function entriesFor(client: PoolClient, sessionId: string) {
  const result = await client.query(`select student_id as "studentId", student_name as name, student_nis as nis,
    attendance, jilid, page, fluency, adab, note from lesson_entry where session_id = $1 order by student_name, student_id`, [sessionId]);
  return result.rows;
}

// Read-only hint for the editor: each student's latest submitted Hadir reading in the same class before
// this session. Kept out of the stored entries and audit data.
async function withPrevious(client: PoolClient, sessionId: string, entries: { studentId: string }[]) {
  const result = await client.query(`select e.student_id as "studentId", p.date, p.jilid, p.page, p.fluency
    from lesson_entry e join lesson_session s on s.id = e.session_id
    join lateral (select l.session_date::text as date, x.jilid, x.page, x.fluency
      from lesson_entry x join lesson_session l on l.id = x.session_id
      where x.student_id = e.student_id and l.class_id = s.class_id and l.state = 'submitted'
        and x.attendance = 'Hadir' and x.jilid is not null and (l.session_date, l.number) < (s.session_date, s.number)
      order by l.session_date desc, l.number desc limit 1) p on true
    where e.session_id = $1`, [sessionId]);
  const previous = new Map(result.rows.map(({ studentId, ...row }) => [studentId, row]));
  return entries.map(entry => ({ ...entry, previous: previous.get(entry.studentId) ?? null }));
}

// Adab is required for present students except in imported history and in lessons sent before adab existed.
const adabRequired = (session: { state: string; source?: string | null }, entries: { adab?: string | null }[]) =>
  session.source !== 'history' && !(session.state === 'submitted' && !entries.some(entry => entry.adab));

export async function listLessons(db: Pool, actorId: string, classId: string) {
  return transaction(db, async client => {
    await authorizeClass(client, actorId, classId);
    const result = await client.query(`select id, class_id as "classId", session_date::text as date, number, state, version
      from lesson_session where class_id = $1 order by session_date desc, number desc`, [classId]);
    return result.rows;
  });
}

export async function listProgress(db: Pool, actorId: string, studentId: string) {
  const result = await db.query(`select l.id, l.session_date::text as date, l.number, c.name as "className",
    e.attendance, e.jilid, e.page, e.fluency, e.adab, e.note, u.name as "teacherName", tp.gender as "teacherGender"
    from lesson_entry e join lesson_session l on l.id = e.session_id
    join school_class c on c.id = l.class_id join user_role r on r.user_id = $1 and r.enabled
    left join "user" u on u.id = l.created_by left join teacher_profile tp on tp.user_id = l.created_by
    where e.student_id = $2 and l.state = 'submitted' and (
      r.role = 'admin' or (r.role = 'guru' and exists (select 1 from teacher_class t where t.user_id = r.user_id and t.class_id = l.class_id))
      or (r.role = 'wali' and exists (select 1 from guardian_student g where g.user_id = r.user_id and g.student_id = e.student_id))
    ) order by l.session_date desc, l.number desc`, [actorId, studentId]);
  return result.rows;
}

export function reportBounds(date: string, period: string) {
  const day = new Date(`${validDate(date)}T00:00:00Z`);
  const start = new Date(day), end = new Date(day);
  if (period === 'Harian') end.setUTCDate(end.getUTCDate() + 1);
  else if (period === 'Pekanan') {
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    end.setTime(start.getTime()); end.setUTCDate(end.getUTCDate() + 7);
  } else if (period === 'Bulanan') {
    start.setUTCDate(1); end.setUTCDate(1); end.setUTCMonth(end.getUTCMonth() + 1);
  } else if (period === 'Tahunan') {
    start.setUTCMonth(0, 1); end.setUTCMonth(0, 1); end.setUTCFullYear(end.getUTCFullYear() + 1);
  } else throw new MasterError(400, 'Periode tidak valid.');
  const iso = (value: Date) => `${String(value.getUTCFullYear()).padStart(4, '0')}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
  return { start: iso(start), end: iso(end) };
}

export async function studentProgressExport(db: Pool, actorId: string, studentId: string, date: string, period: string) {
  const bounds = period === 'Semua' ? null : reportBounds(date, period);
  const result = await db.query(`select s.name, s.nis, p.* from student s
    join user_role r on r.user_id=$1 and r.enabled
    left join lateral (
      select l.id, l.session_date::text as date, l.number, c.name as "className",
        e.attendance, e.jilid, e.page, e.fluency, e.adab, e.note
      from lesson_entry e join lesson_session l on l.id=e.session_id join school_class c on c.id=l.class_id
      where e.student_id=s.id and l.state='submitted'
        and ($3::date is null or (l.session_date >= $3::date and l.session_date < $4::date))
        and (r.role <> 'guru' or exists (select 1 from teacher_class t where t.user_id=r.user_id and t.class_id=l.class_id))
      order by l.session_date desc, l.number desc, l.id limit 20001
    ) p on true
    where s.id=$2 and (r.role='admin' or
      (r.role='wali' and exists (select 1 from guardian_student g where g.user_id=r.user_id and g.student_id=s.id)) or
      (r.role='guru' and exists (select 1 from class_enrollment ce join teacher_class t on t.class_id=ce.class_id and t.user_id=r.user_id
        where ce.student_id=s.id and ce.starts_on <= current_date and (ce.ends_on is null or ce.ends_on >= current_date))))
    order by p.date desc nulls last, p.number desc, p.id`, [actorId, studentId, bounds?.start ?? null, bounds?.end ?? null]);
  if (!result.rowCount) throw new MasterError(403, 'Akses ditolak.');
  if (result.rows.length > 20000) throw new MasterError(413, 'Laporan terlalu besar; pilih periode yang lebih pendek.');
  const { name, nis } = result.rows[0];
  return { name, nis, rows: result.rows.filter(row => row.id !== null) };
}

/** Dashboard guru: santri terbaik dan terendah of each active class the guru teaches, from the month's submitted lessons. */
export async function classStandings(db: Pool, actorId: string, date: string) {
  const bounds = reportBounds(date, 'Bulanan');
  return transaction(db, async client => {
    const role = await client.query('select role from user_role where user_id = $1 and enabled for share', [actorId]);
    if (role.rows[0]?.role !== 'guru') throw new MasterError(403, 'Akses ditolak.');
    const classes = (await client.query(`select c.id as "classId", c.name as "className" from teacher_class t join school_class c on c.id = t.class_id
      where t.user_id = $1 and c.active order by lower(c.name), c.id`, [actorId])).rows as { classId: string; className: string }[];
    // Only santri still placed in the class; counts follow the dashboard: kelancaran and adab among Hadir.
    const counts = (await client.query(`select l.class_id as "classId", e.student_id as "studentId", min(e.student_name) as name,
      count(*) filter (where e.attendance in ('Hadir', 'Izin', 'Sakit', 'Alpa'))::int as recorded,
      count(*) filter (where e.attendance = 'Hadir')::int as hadir,
      count(*) filter (where e.attendance = 'Hadir' and e.fluency = 'Lancar')::int as lancar,
      count(*) filter (where e.attendance = 'Hadir' and e.fluency in ('Lancar', 'Belum lancar'))::int as dinilai,
      count(*) filter (where e.attendance = 'Hadir' and e.adab = 'Baik')::int as baik,
      count(*) filter (where e.attendance = 'Hadir' and e.adab in ('Baik', 'Tidak baik'))::int as "adabDinilai"
      from lesson_session l join lesson_entry e on e.session_id = l.id
      where l.class_id = any($1) and l.state = 'submitted' and l.session_date >= $2::date and l.session_date < $3::date
        and exists (select 1 from class_enrollment ce where ce.student_id = e.student_id and ce.class_id = l.class_id
          and ce.starts_on <= current_date and (ce.ends_on is null or ce.ends_on >= current_date))
      group by l.class_id, e.student_id`, [classes.map(c => c.classId), bounds.start, bounds.end])).rows as (StandingCounts & { classId: string })[];
    return classes.map(c => ({ ...c, month: bounds.start.slice(0, 7), minMeetings: MIN_MEETINGS, ...rankStudents(counts.filter(row => row.classId === c.classId)) }));
  });
}

export async function dashboardSummary(db: Pool, actorId: string, date: string, classId = '', offset = 0) {
  const bounds = reportBounds(date, 'Bulanan');
  if (!Number.isInteger(offset) || offset < 0 || offset > 1000000) throw new MasterError(400, 'Halaman rekap tidak valid.');
  return transaction(db, async client => {
  await client.query('set transaction isolation level repeatable read');
  const role = await client.query('select role from user_role where user_id = $1 and enabled for share', [actorId]);
  if (!['admin', 'guru', 'wali'].includes(role.rows[0]?.role)) throw new MasterError(403, 'Akses ditolak.');
  const result = await client.query(`select count(distinct l.id) filter (where e.student_id is not null)::int as sessions,
    count(e.student_id)::int as records,
    count(*) filter (where e.attendance = 'Hadir')::int as hadir,
    count(*) filter (where e.attendance = 'Izin')::int as izin,
    count(*) filter (where e.attendance = 'Sakit')::int as sakit,
    count(*) filter (where e.attendance = 'Alpa')::int as alpa,
    count(*) filter (where e.attendance = 'Hadir' and e.fluency = 'Lancar')::int as lancar,
    count(*) filter (where e.attendance = 'Hadir' and e.fluency in ('Lancar', 'Belum lancar'))::int as dinilai
    from user_role r
    left join lesson_session l on l.state = 'submitted' and l.session_date >= $2::date and l.session_date < $3::date
      and ($4::text = '' or l.class_id = $4)
      and (r.role <> 'guru' or exists (select 1 from teacher_class t where t.user_id = r.user_id and t.class_id = l.class_id))
    left join lesson_entry e on e.session_id = l.id
      and (r.role <> 'wali' or exists (select 1 from guardian_student g where g.user_id = r.user_id and g.student_id = e.student_id))
    where r.user_id = $1 and r.enabled and r.role in ('admin','guru','wali') group by r.user_id`, [actorId, bounds.start, bounds.end, classId]);
  if (!result.rowCount) throw new MasterError(403, 'Akses ditolak.');
  const summary = result.rows[0];
  const recorded = summary.hadir + summary.izin + summary.sakit + summary.alpa;
  const trendRows = await client.query(`select ((extract(day from l.session_date)::int - 1) / 7 + 1) as week,
    count(e.student_id)::int as records,
    count(*) filter (where e.attendance = 'Hadir')::int as hadir,
    count(*) filter (where e.attendance in ('Hadir', 'Izin', 'Sakit', 'Alpa'))::int as recorded,
    count(*) filter (where e.attendance = 'Hadir' and e.fluency = 'Lancar')::int as lancar,
    count(*) filter (where e.attendance = 'Hadir' and e.fluency in ('Lancar', 'Belum lancar'))::int as dinilai
    from user_role r join lesson_session l on l.state = 'submitted' and l.session_date >= $2::date and l.session_date < $3::date
      and ($4::text = '' or l.class_id = $4)
      and (r.role <> 'guru' or exists (select 1 from teacher_class t where t.user_id = r.user_id and t.class_id = l.class_id))
    join lesson_entry e on e.session_id = l.id
      and (r.role <> 'wali' or exists (select 1 from guardian_student g where g.user_id = r.user_id and g.student_id = e.student_id))
    where r.user_id = $1 and r.enabled and r.role in ('admin','guru','wali')
    group by week order by week`, [actorId, bounds.start, bounds.end, classId]);
  const daysInMonth = (Date.parse(bounds.end) - Date.parse(bounds.start)) / 86400000;
  const trend = Array.from({ length: Math.ceil(daysInMonth / 7) }, (_, index) => {
    const row = trendRows.rows.find(item => item.week === index + 1);
    return { week: index + 1, records: row?.records ?? 0,
      attendancePercent: row?.recorded ? Math.round(100 * row.hadir / row.recorded) : null,
      fluencyPercent: row?.dinilai ? Math.round(100 * row.lancar / row.dinilai) : null };
  });
  let classes: { id: string; name: string; records: number; hadir: number; lancar: number; attendancePercent: number | null; fluencyPercent: number | null }[] = [];
  let hasMore = false;
  if (role.rows[0].role !== 'wali') {
    const groups = await client.query(`select c.id, c.name, count(e.student_id)::int as records,
      count(*) filter (where e.attendance = 'Hadir')::int as hadir,
      count(*) filter (where e.attendance = 'Hadir' and e.fluency = 'Lancar')::int as lancar,
      count(*) filter (where e.attendance = 'Hadir' and e.fluency in ('Lancar', 'Belum lancar'))::int as dinilai
      from school_class c left join lesson_session l on l.class_id = c.id and l.state = 'submitted'
        and l.session_date >= $2::date and l.session_date < $3::date
      left join lesson_entry e on e.session_id = l.id
      where ($4::text = '' or c.id = $4) and ($5 = 'admin' or exists
        (select 1 from teacher_class t where t.user_id = $1 and t.class_id = c.id))
      group by c.id, c.name order by c.name, c.id limit 51 offset $6`, [actorId, bounds.start, bounds.end, classId, role.rows[0].role, offset]);
    hasMore = groups.rows.length > 50;
    classes = groups.rows.slice(0, 50).map(row => ({ ...row,
      attendancePercent: row.records ? Math.round(100 * row.hadir / row.records) : null,
      fluencyPercent: row.dinilai ? Math.round(100 * row.lancar / row.dinilai) : null }));
  }
  return { ...summary, attendancePercent: recorded ? Math.round(100 * summary.hadir / recorded) : null,
    fluencyPercent: summary.dinilai ? Math.round(100 * summary.lancar / summary.dinilai) : null, trend, classes, offset, hasMore };
  });
}

// What needs doing now, for the dashboard: today's lesson state per class the actor can record,
// and (admin only) report cards awaiting approval. "today" is the TPQ's local date sent by the client.
// The Jadwal KBM of the semester covering today adds each class's lessons today (a guru gets only the ones they
// teach, or the ones of their class without a named teacher), puts scheduled classes first by time, and the uniform.
export async function dashboardTasks(db: Pool, actorId: string, todayValue: unknown) {
  const today = validDate(todayValue);
  return transaction(db, async client => {
    await client.query('set transaction isolation level repeatable read');
    const role = (await client.query('select role from user_role where user_id = $1 and enabled', [actorId])).rows[0]?.role;
    if (role !== 'admin' && role !== 'guru') throw new MasterError(403, 'Akses ditolak.');
    const periodId = (await client.query(`select id from academic_period where starts_on <= $1::date and ends_on >= $1::date
      order by starts_on desc, id limit 1`, [today])).rows[0]?.id ?? null;
    // On a hari libur no class is scheduled; a kelas pengganti can still be recorded.
    const holiday = await holidayOn(client, today);
    const classes = await client.query(`select c.id, c.name, d.id as "draftId", coalesce(d.recorded, 0) as recorded, coalesce(d.total, 0) as total,
        (select count(*)::int from lesson_session s where s.class_id = c.id and s.session_date = $2::date and s.state = 'submitted') as submitted,
        coalesce(sch.items, '[]'::json) as schedule
      from school_class c
      left join lateral (select json_agg(json_build_object('startsAt', to_char(s.starts_at, 'HH24:MI'), 'endsAt', to_char(s.ends_at, 'HH24:MI'),
          'session', s.session, 'place', s.place, 'teacherName', u.name, 'teacherGender', tp.gender) order by s.starts_at, s.id) as items, min(s.starts_at) as first
        from schedule_slot s left join "user" u on u.id = s.teacher_id left join teacher_profile tp on tp.user_id = s.teacher_id
        where s.period_id = $4 and s.class_id = c.id and s.weekday = extract(isodow from $2::date) and not $5::boolean
          and ($3 = 'admin' or s.teacher_id is null or s.teacher_id = $1)) sch on true
      left join lateral (select l.id, count(e.attendance)::int as recorded, count(e.student_id)::int as total
        from lesson_session l left join lesson_entry e on e.session_id = l.id
        where l.class_id = c.id and l.session_date = $2::date and l.state = 'draft'
        group by l.id, l.number order by l.number desc limit 1) d on true
      where c.active and ($3 = 'admin' or exists (select 1 from teacher_class t where t.user_id = $1 and t.class_id = c.id))
      order by sch.first nulls last, c.name, c.id limit 101`, [actorId, today, role, periodId, !!holiday]);
    const scheduled = !!periodId && !!(await client.query('select 1 from schedule_slot where period_id = $1 limit 1', [periodId])).rowCount;
    const uniform = periodId ? (await client.query('select uniform from schedule_uniform where period_id = $1 and weekday = extract(isodow from $2::date)', [periodId, today])).rows[0]?.uniform ?? null : null;
    const pending = role !== 'admin' ? [] : (await client.query(`select r.class_id as "classId", c.name as "className", p.id as "periodId",
        r.school_year as "schoolYear", r.semester, count(*)::int as count
      from report_card r join school_class c on c.id = r.class_id
      left join academic_period p on p.school_year = r.school_year and p.semester = r.semester
      where r.state = 'submitted'
      group by r.class_id, c.name, p.id, r.school_year, r.semester
      order by r.school_year desc, r.semester desc, c.name, r.class_id`)).rows;
    return { date: today, holiday, scheduled, uniform, hasMoreClasses: classes.rows.length > 100, today: classes.rows.slice(0, 100), pending };
  });
}

export async function classReport(db: Pool, actorId: string, classId: string, date: string, period: string, offset: number) {
  const bounds = reportBounds(date, period);
  if (!Number.isInteger(offset) || offset < 0 || offset > 1000000) throw new MasterError(400, 'Halaman laporan tidak valid.');
  return transaction(db, async client => {
    await client.query('set transaction isolation level repeatable read');
    await authorizeClass(client, actorId, classId);
    const filter = `l.class_id = $1 and l.state = 'submitted' and l.session_date >= $2::date and l.session_date < $3::date`;
    const params = [classId, bounds.start, bounds.end];
    const result = await client.query(`select count(distinct l.id)::int as sessions, count(distinct e.student_id)::int as students,
      count(e.student_id)::int as records,
      count(*) filter (where e.attendance = 'Hadir')::int as hadir,
      count(*) filter (where e.attendance = 'Izin')::int as izin,
      count(*) filter (where e.attendance = 'Sakit')::int as sakit,
      count(*) filter (where e.attendance = 'Alpa')::int as alpa,
      count(*) filter (where e.attendance = 'Hadir' and e.fluency = 'Lancar')::int as lancar,
      count(*) filter (where e.attendance = 'Hadir' and e.fluency in ('Lancar', 'Belum lancar'))::int as dinilai,
      count(*) filter (where e.attendance = 'Hadir' and e.adab = 'Baik')::int as "adabBaik",
      count(*) filter (where e.attendance = 'Hadir' and e.adab in ('Baik', 'Tidak baik'))::int as "adabDinilai"
      from lesson_session l join lesson_entry e on e.session_id = l.id where ${filter}`, params);
    const details = await client.query(`select l.session_date::text as date, l.number, e.student_id as "studentId", e.student_name as name,
      e.student_nis as nis, e.attendance, e.jilid, e.page, e.fluency, e.adab, e.note
      from lesson_session l join lesson_entry e on e.session_id = l.id where ${filter}
      order by l.session_date desc, l.number desc, e.student_name, e.student_id limit 50 offset $4`, [...params, offset]);
    const summary = result.rows[0];
    const recorded = summary.hadir + summary.izin + summary.sakit + summary.alpa;
    return { classId, date, period, offset, limit: 50, summary: { ...summary, attendancePercent: recorded ? Math.round(100 * summary.hadir / recorded) : null, fluencyPercent: summary.dinilai ? Math.round(100 * summary.lancar / summary.dinilai) : null, adabPercent: summary.adabDinilai ? Math.round(100 * summary.adabBaik / summary.adabDinilai) : null }, items: details.rows };
  });
}

export async function classReportExport(db: Pool, actorId: string, classId: string, date: string, period: string) {
  const bounds = reportBounds(date, period);
  return transaction(db, async client => {
    await authorizeClass(client, actorId, classId);
    const cls = await client.query('select name from school_class where id=$1', [classId]);
    if (!cls.rowCount) throw new MasterError(404, 'Kelas tidak ditemukan.');
    const result = await client.query(`select l.session_date::text as date, l.number, e.student_id as "studentId", e.student_name as name, e.student_nis as nis,
      e.attendance, e.jilid, e.page, e.fluency, e.adab, e.note from lesson_session l join lesson_entry e on e.session_id = l.id
      where l.class_id = $1 and l.state = 'submitted' and l.session_date >= $2::date and l.session_date < $3::date
      order by l.session_date desc, l.number desc, e.student_name, e.student_id limit 20001`, [classId, bounds.start, bounds.end]);
    if (result.rows.length > 20000) throw new MasterError(413, 'Laporan terlalu besar; pilih periode yang lebih pendek.');
    return { className: cls.rows[0].name as string, rows: result.rows };
  });
}

export async function getLesson(db: Pool, actorId: string, id: string) {
  return transaction(db, async client => {
    const found = await client.query('select id, class_id as "classId", session_date::text as date, number, state, version, source, created_by as "createdBy" from lesson_session where id = $1', [id]);
    if (!found.rowCount) throw new MasterError(404, 'Pertemuan tidak ditemukan.');
    await authorizeClass(client, actorId, found.rows[0].classId);
    const entries = await entriesFor(client, id);
    return { ...found.rows[0], adabRequired: adabRequired(found.rows[0], entries), entries: await withPrevious(client, id, entries) };
  });
}

export async function createLesson(db: Pool, actorId: string, input: Record<string, unknown>, today = jakartaToday()) {
  return transaction(db, async client => {
    const classId = requiredText(input.classId, 'Kelas', 100);
    const date = validDate(input.date);
    if (date > today) throw new MasterError(400, 'Tanggal pertemuan tidak boleh melewati hari ini.');
    const number = input.number;
    if (typeof number !== 'number' || !Number.isInteger(number) || number < 1 || number > 99) throw new MasterError(400, 'Nomor pertemuan tidak valid.');
    await authorizeClass(client, actorId, classId);
    await requireActiveClass(client, classId, 'Kelas tidak ditemukan.', 'Kelas nonaktif. Pertemuan baru tidak dapat dibuat.');
    const roster = await client.query(`select s.id, s.name, s.nis from student s join class_enrollment e on e.student_id = s.id
      where e.class_id = $1 and e.starts_on <= $2::date and (e.ends_on is null or e.ends_on >= $2::date)
      order by s.name, s.id for share of s, e`, [classId, date]);
    if (!roster.rowCount) throw new MasterError(400, 'Tidak ada santri yang terdaftar pada tanggal tersebut.');
    if (roster.rows.length > 500) throw new MasterError(400, 'Kelas melebihi batas 500 santri.');
    await client.query('select pg_advisory_xact_lock(hashtext($1), hashtext($2))', [classId, date]);
    const id = randomUUID();
    await client.query('insert into lesson_session (id, class_id, session_date, number, state, created_by) values ($1,$2,$3,$4,$5,$6)', [id, classId, date, number, 'draft', actorId]);
    await client.query(`insert into lesson_entry (session_id, student_id, student_name, student_nis)
      select $1, x.id, x.name, x.nis from jsonb_to_recordset($2::jsonb) as x(id text, name text, nis text)`, [id, JSON.stringify(roster.rows)]);
    const entries = await entriesFor(client, id);
    await client.query('insert into lesson_audit (id, session_id, actor_id, action, after_data) values ($1,$2,$3,$4,$5)', [randomUUID(), id, actorId, 'created', JSON.stringify(entries)]);
    return { id, classId, date, number, state: 'draft', version: 1, createdBy: actorId, adabRequired: true, entries: await withPrevious(client, id, entries) };
  });
}

// Draft deletion: a teacher may remove only drafts they created; admins any draft. Submitted lessons
// are corrected, never deleted. The draft and its audit trail are kept in record_deletion_audit.
export async function deleteLessonDraft(db: Pool, actorId: string, id: string, version: unknown) {
  return transaction(db, async client => {
    const found = await client.query(`select l.id, l.class_id as "classId", l.session_date::text as date, l.number, l.state, l.version, l.source,
      l.created_by as "createdBy", c.name as "className" from lesson_session l join school_class c on c.id = l.class_id where l.id = $1 for update of l`, [id]);
    if (!found.rowCount) throw new MasterError(404, 'Pertemuan tidak ditemukan.');
    const session = found.rows[0];
    requireDraftOwner(await authorizeClass(client, actorId, session.classId), actorId, session.createdBy);
    if (session.state !== 'draft') throw new MasterError(409, 'Pertemuan yang sudah dikirim tidak dapat dihapus. Gunakan koreksi.');
    requireCurrentVersion(version, session.version);
    const entries = await entriesFor(client, id);
    const audit = await takeAuditTrail(client, 'lesson', id);
    await client.query('delete from lesson_entry where session_id = $1', [id]);
    await client.query('delete from lesson_session where id = $1', [id]);
    const { className, ...lesson } = session;
    await recordDeletion(client, actorId, 'lesson', id, `${className} - ${session.date} - Pertemuan ${session.number}`, { lesson, entries, audit });
    return { id, deleted: true };
  });
}

// Adab is required with the other progress fields for a present student, except in imported history and in
// lessons recorded before adab existed (withoutAdab), which stay correctable without inventing one.
function parseEntries(value: unknown, submitted: boolean, historical = false, withoutAdab = false): Entry[] {
  if (!Array.isArray(value) || !value.length || value.length > 500) throw new MasterError(400, 'Daftar santri tidak valid.');
  const entries = value.map((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new MasterError(400, 'Catatan santri tidak valid.');
    const row = item as Record<string, unknown>;
    const studentId = requiredText(row.studentId, 'Santri', 100);
    const optionalText = (v: unknown, max: number) => v == null || v === '' ? null : requiredText(v, 'Catatan', max);
    const attendance = optionalText(row.attendance, 20), jilid = optionalText(row.jilid, 50), fluency = optionalText(row.fluency, 30), adab = optionalText(row.adab, 20), note = optionalText(row.note, 1000);
    const page = row.page == null || row.page === '' ? null : row.page;
    if (attendance !== null && !['Hadir', 'Izin', 'Sakit', 'Alpa'].includes(attendance)) throw new MasterError(400, 'Kehadiran tidak valid.');
    if (fluency !== null && !['Lancar', 'Belum lancar'].includes(fluency)) throw new MasterError(400, 'Kelancaran tidak valid.');
    if (adab !== null && !['Baik', 'Tidak baik'].includes(adab)) throw new MasterError(400, 'Adab tidak valid.');
    if (page !== null && (typeof page !== 'number' || !Number.isInteger(page) || page < 1 || page > 100000)) throw new MasterError(400, 'Halaman tidak valid.');
    if (submitted && (!attendance || (!historical && attendance === 'Hadir' && (!jilid || page === null || !fluency || (!withoutAdab && !adab))))) throw new MasterError(400, 'Lengkapi kehadiran, capaian, dan adab santri yang hadir.');
    return { studentId, attendance, jilid, page, fluency, adab, note } as Entry;
  });
  if (new Set(entries.map(row => row.studentId)).size !== entries.length) throw new MasterError(400, 'Santri tercatat lebih dari sekali.');
  return entries;
}

export async function saveLesson(db: Pool, actorId: string, id: string, input: Record<string, unknown>) {
  return transaction(db, async client => {
    const found = await client.query('select id, class_id as "classId", state, version, source from lesson_session where id = $1 for update', [id]);
    if (!found.rowCount) throw new MasterError(404, 'Pertemuan tidak ditemukan.');
    const session = found.rows[0];
    await authorizeClass(client, actorId, session.classId);
    if (!Number.isInteger(input.version) || input.version !== session.version) throw new MasterError(409, 'Data berubah. Muat ulang sebelum menyimpan.');
    if (input.state !== 'draft' && input.state !== 'submitted') throw new MasterError(400, 'Status tidak valid.');
    const correcting = session.state === 'submitted';
    if (correcting && input.state !== 'submitted') throw new MasterError(409, 'Pertemuan terkirim tidak dapat dikembalikan menjadi draf.');
    const reason = correcting ? requiredText(input.reason, 'Alasan koreksi', 1000) : null;
    if (reason !== null && reason.length < 3) throw new MasterError(400, 'Alasan koreksi minimal 3 karakter.');
    const before = await entriesFor(client, id);
    const withoutAdab = !adabRequired(session, before);
    const rows = parseEntries(input.entries, input.state === 'submitted', session.source === 'history', withoutAdab);
    const roster = new Set(before.map(row => row.studentId));
    if (rows.length !== roster.size || rows.some(row => !roster.has(row.studentId))) throw new MasterError(400, 'Daftar santri tidak sesuai pertemuan.');
    await client.query(`update lesson_entry e set attendance = r.attendance, jilid = r.jilid, page = r.page, fluency = r.fluency, adab = r.adab, note = r.note
      from jsonb_to_recordset($2::jsonb) as r("studentId" text, attendance text, jilid text, page integer, fluency text, adab text, note text)
      where e.session_id = $1 and e.student_id = r."studentId"`, [id, JSON.stringify(rows)]);
    await client.query('update lesson_session set state = $1, version = version + 1, updated_at = now() where id = $2', [input.state, id]);
    const after = await entriesFor(client, id);
    await client.query('insert into lesson_audit (id, session_id, actor_id, action, before_data, after_data, correction_reason) values ($1,$2,$3,$4,$5,$6,$7)', [randomUUID(), id, actorId, correcting ? 'corrected' : input.state === 'submitted' ? 'submitted' : 'draft_saved', JSON.stringify(before), JSON.stringify(after), reason]);
    return { ...session, state: input.state, version: session.version + 1, adabRequired: adabRequired({ ...session, state: input.state }, after), entries: await withPrevious(client, id, after) };
  });
}
