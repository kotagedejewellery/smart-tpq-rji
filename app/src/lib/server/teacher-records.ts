import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { scheduledDates, summarizeTeacherAttendance, teacherMonth, teacherWorkMinutes, workScheduleSummary, type SchedulePeriod } from '../teacher-attendance';
import { adminTransaction, jakartaToday, MasterError, requiredText, validDate } from './master';
import { reportBounds } from './lessons';
import { recordDeletion, requireCurrentVersion } from './deletion';
import { holidayDates } from './holidays';

const fields = ['h', 'session1', 'session2', 'session3', 'ev', 'tb'] as const;

/** Today in the TPQ's time zone: a guru may fill only this date. */
export { jakartaToday } from './master';

// Jadwal KBM weekdays of the teacher per semester that overlaps the month.
async function teacherSchedulePeriods(client: PoolClient, teacherIds: string[], start: string, end: string) {
  const result = await client.query(`select s.teacher_id as "teacherId", p.starts_on::text as "startsOn", p.ends_on::text as "endsOn", array_agg(distinct s.weekday) as weekdays
    from schedule_slot s join academic_period p on p.id = s.period_id
    where s.teacher_id = any($1) and p.starts_on < $3::date and p.ends_on >= $2::date group by s.teacher_id, p.id`, [teacherIds, start, end]);
  const byTeacher = new Map<string, SchedulePeriod[]>();
  for (const row of result.rows) byTeacher.set(row.teacherId, [...byTeacher.get(row.teacherId) ?? [], row]);
  return byTeacher;
}

async function workScheduleEntries(client: PoolClient, teacherIds: string[]) {
  const result = await client.query(`select teacher_id as "teacherId", weekday, to_char(arrival, 'HH24:MI') as arrival, to_char(departure, 'HH24:MI') as departure
    from teacher_work_schedule where teacher_id = any($1) order by weekday`, [teacherIds]);
  const byTeacher = new Map<string, { weekday: number; arrival: string; departure: string }[]>();
  for (const { teacherId, ...entry } of result.rows) byTeacher.set(teacherId, [...byTeacher.get(teacherId) ?? [], entry]);
  return byTeacher;
}

export async function teacherAttendance(db: Pool, actorId: string, teacherId: string, date: string, today = jakartaToday()) {
  date = validDate(date);
  const month = reportBounds(date, 'Bulanan'), week = reportBounds(date, 'Pekanan');
  const client = await db.connect();
  try {
    await client.query('begin');
    const actor = await client.query('select role from user_role where user_id = $1 and enabled for share', [actorId]);
    if (actor.rows[0]?.role !== 'admin' && !(actor.rows[0]?.role === 'guru' && actorId === teacherId)) throw new MasterError(403, 'Akses ditolak.');
    const target = await client.query('select role from user_role where user_id = $1 for share', [teacherId]);
    if (target.rows[0]?.role !== 'guru') throw new MasterError(404, 'Akun guru tidak ditemukan.');
    const result = await client.query(`select attendance_date::text as date, h, session1, session2, session3, ev, tb,
      to_char(arrival, 'HH24:MI') as arrival, to_char(departure, 'HH24:MI') as departure, note, version
      from teacher_attendance where user_id = $1 and ((attendance_date >= $2::date and attendance_date < $3::date) or (attendance_date >= $4::date and attendance_date < $5::date)) order by attendance_date`, [teacherId, month.start, month.end, week.start, week.end]);
    const schedules = await client.query(`select s.id, s.source_label as "sourceLabel", s.created_at as "createdAt",
      json_agg(json_build_object('weekday',e.weekday,'arrival',to_char(e.arrival,'HH24:MI'),'departure',to_char(e.departure,'HH24:MI')) order by array_position(array['Senin','Selasa','Rabu','Kamis','Jum''at','Sabtu'],e.weekday)) as entries
      from teacher_schedule_snapshot s join teacher_schedule_entry e on e.snapshot_id=s.id where s.teacher_id=$1 group by s.id order by s.created_at desc, s.id`, [teacherId]);
    const periods = (await teacherSchedulePeriods(client, [teacherId], month.start, month.end)).get(teacherId) ?? [];
    const amal = (await workScheduleEntries(client, [teacherId])).get(teacherId) ?? [];
    const holidays = await holidayDates(client, month.start, month.end);
    const open = await monthOpen(client, date.slice(0, 7));
    const openMonths = await openAttendanceMonths(client);
    const missedDays = await missedScheduledDays(client, teacherId, openMonths, today);
    const sessions = await client.query(`select distinct s.session from schedule_slot s join academic_period p on p.id = s.period_id
      where s.teacher_id = $1 and s.session is not null and s.weekday = extract(isodow from $2::date) and $2::date between p.starts_on and p.ends_on order by 1`, [teacherId, date]);
    await client.query('commit');
    const monthRows = result.rows.filter(row => row.date >= month.start && row.date < month.end);
    const weekRows = result.rows.filter(row => row.date >= week.start && row.date < week.end && row.arrival && row.departure);
    const weeklyMinutes = weekRows.reduce((sum, row) => sum + (teacherWorkMinutes(row.arrival, row.departure) ?? 0), 0);
    return { teacherId, date, current: result.rows.find(row => row.date === date) ?? null, monthCount: monthRows.length,
      summary: summarizeTeacherAttendance(monthRows), weeklyMinutes: weekRows.length ? weeklyMinutes : null,
      estimatedFourWeeksMinutes: weekRows.length ? weeklyMinutes * 4 : null, schedules: schedules.rows,
      editable: actor.rows[0].role === 'admin' || guruMayFill(date, today, open), monthOpen: open, openMonths, missedDays, scheduledSessions: holidays.has(date) ? [] : sessions.rows.map(row => row.session as number),
      month: teacherMonth(month.start.slice(0, 7), monthRows, scheduledDates(month.start.slice(0, 7), periods, holidays), holidays),
      workSchedule: workScheduleSummary(amal) };
  } catch (err) { await client.query('rollback'); throw err; }
  finally { client.release(); }
}

// Whether admin has opened the month (YYYY-MM) for guru to fill missed days. The share lock waits for a concurrent close.
async function monthOpen(client: PoolClient, month: string, lock = false) {
  return !!(await client.query(`select open from teacher_attendance_month where month = $1${lock ? ' for share' : ''}`, [month])).rows[0]?.open;
}
/** Months (YYYY-MM, newest first) admin has opened for guru self-entry; a future month can never be opened. */
export async function openAttendanceMonths(client: PoolClient) {
  const result = await client.query('select month from teacher_attendance_month where open order by month desc');
  return result.rows.map(row => row.month as string);
}
// Days before today in the opened months that the guru was scheduled for (Jadwal KBM, not a holiday) but has no presensi.
async function missedScheduledDays(client: PoolClient, teacherId: string, months: string[], today: string) {
  const missed: string[] = [];
  for (const month of months) {
    const bounds = reportBounds(`${month}-01`, 'Bulanan');
    const periods = (await teacherSchedulePeriods(client, [teacherId], bounds.start, bounds.end)).get(teacherId) ?? [];
    if (!periods.length) continue;
    const holidays = await holidayDates(client, bounds.start, bounds.end);
    const filled = new Set((await client.query(`select attendance_date::text as date from teacher_attendance
      where user_id = $1 and attendance_date >= $2::date and attendance_date < $3::date`, [teacherId, bounds.start, bounds.end])).rows.map(row => row.date as string));
    missed.push(...[...scheduledDates(month, periods, holidays)].filter(date => date < today && !filled.has(date)));
  }
  return missed.sort();
}
// A guru may fill their own presensi for today, or for an earlier day of a month admin has opened. Never a future day.
const guruMayFill = (date: string, today: string, open: boolean) => date === today || (date < today && open);

/** Admin opens or closes a month (not a future one) for guru self-entry; changes are audited, repeats change nothing. */
export async function setAttendanceMonth(db: Pool, actorId: string, input: Record<string, unknown>, today = jakartaToday()) {
  return adminTransaction(db, actorId, async client => {
    const month = input.month;
    if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new MasterError(400, 'Bulan tidak valid.');
    if (typeof input.open !== 'boolean') throw new MasterError(400, 'Status akses tidak valid.');
    if (input.open && month > today.slice(0, 7)) throw new MasterError(400, 'Bulan yang belum berjalan tidak dapat dibuka.');
    const before = (await client.query('select open from teacher_attendance_month where month = $1 for update', [month])).rows[0]?.open ?? false;
    if (before !== input.open) {
      await client.query(`insert into teacher_attendance_month (month, open, updated_by) values ($1,$2,$3)
        on conflict (month) do update set open = excluded.open, updated_by = excluded.updated_by, updated_at = current_timestamp`, [month, input.open, actorId]);
      await client.query('insert into teacher_attendance_month_audit (id, actor_id, month, action) values ($1,$2,$3,$4)',
        [randomUUID(), actorId, month, input.open ? 'month_opened' : 'month_closed']);
    }
    return { month, open: input.open };
  });
}

// Admin may fill any date; a guru only their own presensi for today or a missed day of an opened month, and never the jam datang/pulang.
async function attendanceWriter<T>(db: Pool, actorId: string, action: (client: PoolClient, admin: boolean) => Promise<T>) {
  const client = await db.connect();
  try {
    await client.query('begin');
    const role = await client.query('select role from user_role where user_id = $1 and enabled for share', [actorId]);
    if (!['admin', 'guru'].includes(role.rows[0]?.role)) throw new MasterError(403, 'Akses ditolak.');
    const result = await action(client, role.rows[0].role === 'admin');
    await client.query('commit');
    return result;
  } catch (err) { await client.query('rollback'); throw err; }
  finally { client.release(); }
}

export async function saveTeacherAttendance(db: Pool, actorId: string, input: Record<string, unknown>, today = jakartaToday()) {
  return attendanceWriter(db, actorId, async (client, admin) => {
    const teacherId = requiredText(input.teacherId, 'Guru', 100), date = validDate(input.date);
    if (!admin && teacherId !== actorId) throw new MasterError(403, 'Akses ditolak.');
    if (!admin && !guruMayFill(date, today, date < today && await monthOpen(client, date.slice(0, 7), true)))
      throw new MasterError(403, 'Guru hanya dapat mengisi presensi hari ini.');
    const role = await client.query('select role from user_role where user_id = $1 for share', [teacherId]);
    if (role.rows[0]?.role !== 'guru') throw new MasterError(404, 'Akun guru tidak ditemukan.');
    await client.query('select id from "user" where id = $1 for update', [teacherId]);
    const flags: Record<string, boolean | null> = {};
    for (const key of fields) {
      if (input[key] !== null && typeof input[key] !== 'boolean') throw new MasterError(400, 'Centang kegiatan tidak valid.');
      flags[key] = input[key] as boolean | null;
    }
    let arrival = input.arrival == null || input.arrival === '' ? null : input.arrival;
    let departure = input.departure == null || input.departure === '' ? null : input.departure;
    if (admin && ((arrival !== null || departure !== null) && (typeof arrival !== 'string' || typeof departure !== 'string' || teacherWorkMinutes(arrival, departure) === null))) throw new MasterError(400, 'Isi jam datang dan pulang yang valid dan berbeda.');
    const existing = await client.query(`select attendance_date::text as date, h, session1, session2, session3, ev, tb,
      to_char(arrival, 'HH24:MI') as arrival, to_char(departure, 'HH24:MI') as departure, note, version
      from teacher_attendance where user_id = $1 and attendance_date = $2::date for update`, [teacherId, date]);
    const before = existing.rows[0] ?? null;
    if (before ? input.version !== before.version : input.version !== null) throw new MasterError(409, 'Data berubah. Muat ulang sebelum menyimpan.');
    if (!admin) { arrival = before?.arrival ?? null; departure = before?.departure ?? null; }
    const note = input.note === undefined ? before?.note ?? null : input.note === null || input.note === '' ? null : requiredText(input.note, 'Keterangan', 1000);
    const version = before ? before.version + 1 : 1;
    await client.query(`insert into teacher_attendance (user_id, attendance_date, h, session1, session2, session3, ev, tb, arrival, departure, version, note)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
      on conflict (user_id, attendance_date) do update set h = excluded.h, session1 = excluded.session1, session2 = excluded.session2,
      session3 = excluded.session3, ev = excluded.ev, tb = excluded.tb, arrival = excluded.arrival, departure = excluded.departure,
      version = excluded.version, note = excluded.note, updated_at = now()`, [teacherId, date, flags.h, flags.session1, flags.session2, flags.session3, flags.ev, flags.tb, arrival, departure, version, note]);
    const after = { date, ...flags, arrival, departure, note, version };
    await client.query('insert into teacher_attendance_audit (id, actor_id, teacher_id, attendance_date, before_data, after_data) values ($1,$2,$3,$4,$5,$6)', [randomUUID(), actorId, teacherId, date, before ? JSON.stringify(before) : null, JSON.stringify(after)]);
    return after;
  });
}

/** Jam amal: replaces the guru's fixed weekly datang/pulang (admin only). */
export async function saveWorkSchedule(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const teacherId = requiredText(input.teacherId, 'Guru', 100);
    const role = await client.query('select role from user_role where user_id = $1 for share', [teacherId]);
    if (role.rows[0]?.role !== 'guru') throw new MasterError(404, 'Akun guru tidak ditemukan.');
    await client.query('select id from "user" where id = $1 for update', [teacherId]);
    if (!Array.isArray(input.entries) || input.entries.length > 7) throw new MasterError(400, 'Jam amal tidak valid.');
    const entries = input.entries.map(raw => {
      const entry = raw as Record<string, unknown>;
      if (!Number.isInteger(entry?.weekday) || (entry.weekday as number) < 1 || (entry.weekday as number) > 7) throw new MasterError(400, 'Hari jam amal tidak valid.');
      if (typeof entry.arrival !== 'string' || typeof entry.departure !== 'string' || teacherWorkMinutes(entry.arrival, entry.departure) === null) throw new MasterError(400, 'Isi jam datang dan pulang yang valid dan berbeda.');
      return { weekday: entry.weekday as number, arrival: entry.arrival, departure: entry.departure };
    }).sort((a, b) => a.weekday - b.weekday);
    if (new Set(entries.map(e => e.weekday)).size !== entries.length) throw new MasterError(400, 'Setiap hari hanya satu jam amal.');
    const before = (await workScheduleEntries(client, [teacherId])).get(teacherId) ?? [];
    await client.query('delete from teacher_work_schedule where teacher_id = $1', [teacherId]);
    for (const e of entries) await client.query('insert into teacher_work_schedule (teacher_id, weekday, arrival, departure) values ($1,$2,$3,$4)', [teacherId, e.weekday, e.arrival, e.departure]);
    await client.query('insert into teacher_work_schedule_audit (id, actor_id, teacher_id, before_data, after_data) values ($1,$2,$3,$4,$5)', [randomUUID(), actorId, teacherId, JSON.stringify(before), JSON.stringify(entries)]);
    return { teacherId, ...workScheduleSummary(entries) };
  });
}

/** Rekap kehadiran semua guru dalam satu bulan (admin only). */
export async function teacherMonthRecap(db: Pool, actorId: string, month: string) {
  if (typeof month !== 'string' || !/^\d{4}-\d{2}$/.test(month)) throw new MasterError(400, 'Bulan tidak valid.');
  const bounds = reportBounds(`${month}-01`, 'Bulanan');
  return adminTransaction(db, actorId, async client => {
    const teachers = (await client.query(`select u.id as "teacherId", u.name from user_role r join "user" u on u.id = r.user_id
      where r.role = 'guru' and r.enabled order by lower(u.name), u.id`)).rows as { teacherId: string; name: string }[];
    const ids = teachers.map(t => t.teacherId);
    const rows = (await client.query(`select user_id as "teacherId", attendance_date::text as date, h, session1, session2, session3, ev, tb
      from teacher_attendance where user_id = any($1) and attendance_date >= $2::date and attendance_date < $3::date`, [ids, bounds.start, bounds.end])).rows;
    const periods = await teacherSchedulePeriods(client, ids, bounds.start, bounds.end);
    const amal = await workScheduleEntries(client, ids);
    const holidays = await holidayDates(client, bounds.start, bounds.end);
    return { month, open: await monthOpen(client, month), openMonths: await openAttendanceMonths(client), teachers: teachers.map(t => {
      const recap = teacherMonth(month, rows.filter(row => row.teacherId === t.teacherId), scheduledDates(month, periods.get(t.teacherId) ?? [], holidays), holidays);
      const work = workScheduleSummary(amal.get(t.teacherId) ?? []);
      return { ...t, hadir: recap.hadir, totalJam: recap.totalJam, scheduledDays: recap.scheduledDays, percent: recap.percent,
        averageMinutes: work.averageMinutes, weeklyMinutes: work.weeklyMinutes, monthlyMinutes: work.monthlyMinutes };
    }) };
  });
}

export async function deleteTeacherAttendance(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const teacherId = requiredText(input.teacherId, 'Guru', 100), date = validDate(input.date);
    const existing = await client.query(`select a.attendance_date::text as date, a.h, a.session1, a.session2, a.session3, a.ev, a.tb,
      to_char(a.arrival, 'HH24:MI') as arrival, to_char(a.departure, 'HH24:MI') as departure, a.note, a.version, u.name as "teacherName"
      from teacher_attendance a join "user" u on u.id = a.user_id where a.user_id = $1 and a.attendance_date = $2::date for update of a`, [teacherId, date]);
    if (!existing.rowCount) throw new MasterError(404, 'Presensi guru tidak ditemukan.');
    const { teacherName, ...before } = existing.rows[0];
    requireCurrentVersion(input.version, before.version);
    await client.query('delete from teacher_attendance where user_id = $1 and attendance_date = $2::date', [teacherId, date]);
    await recordDeletion(client, actorId, 'attendance', `${teacherId}:${date}`, `${teacherName} - ${date}`, before);
    return { teacherId, date, deleted: true };
  });
}
