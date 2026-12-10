import { randomUUID } from 'node:crypto';
import type { Pool } from 'pg';
import { summarizeTeacherAttendance, teacherWorkMinutes } from '../teacher-attendance';
import { adminTransaction, MasterError, requiredText, validDate } from './master';
import { reportBounds } from './lessons';
import { recordDeletion, requireCurrentVersion } from './deletion';

const fields = ['h', 'session1', 'session2', 'session3', 'ev', 'tb'] as const;

export async function teacherAttendance(db: Pool, actorId: string, teacherId: string, date: string) {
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
    await client.query('commit');
    const monthRows = result.rows.filter(row => row.date >= month.start && row.date < month.end);
    const weekRows = result.rows.filter(row => row.date >= week.start && row.date < week.end && row.arrival && row.departure);
    const weeklyMinutes = weekRows.reduce((sum, row) => sum + (teacherWorkMinutes(row.arrival, row.departure) ?? 0), 0);
    return { teacherId, date, current: result.rows.find(row => row.date === date) ?? null, monthCount: monthRows.length,
      summary: summarizeTeacherAttendance(monthRows), weeklyMinutes: weekRows.length ? weeklyMinutes : null,
      estimatedFourWeeksMinutes: weekRows.length ? weeklyMinutes * 4 : null, schedules: schedules.rows };
  } catch (err) { await client.query('rollback'); throw err; }
  finally { client.release(); }
}

export async function saveTeacherAttendance(db: Pool, actorId: string, input: Record<string, unknown>) {
  return adminTransaction(db, actorId, async client => {
    const teacherId = requiredText(input.teacherId, 'Guru', 100), date = validDate(input.date);
    const role = await client.query('select role from user_role where user_id = $1 for share', [teacherId]);
    if (role.rows[0]?.role !== 'guru') throw new MasterError(404, 'Akun guru tidak ditemukan.');
    await client.query('select id from "user" where id = $1 for update', [teacherId]);
    const flags: Record<string, boolean | null> = {};
    for (const key of fields) {
      if (input[key] !== null && typeof input[key] !== 'boolean') throw new MasterError(400, 'Centang kegiatan tidak valid.');
      flags[key] = input[key] as boolean | null;
    }
    const arrival = input.arrival == null || input.arrival === '' ? null : input.arrival;
    const departure = input.departure == null || input.departure === '' ? null : input.departure;
    if ((arrival !== null || departure !== null) && (typeof arrival !== 'string' || typeof departure !== 'string' || teacherWorkMinutes(arrival, departure) === null)) throw new MasterError(400, 'Isi jam datang dan pulang yang valid dan berbeda.');
    const existing = await client.query(`select attendance_date::text as date, h, session1, session2, session3, ev, tb,
      to_char(arrival, 'HH24:MI') as arrival, to_char(departure, 'HH24:MI') as departure, note, version
      from teacher_attendance where user_id = $1 and attendance_date = $2::date for update`, [teacherId, date]);
    const before = existing.rows[0] ?? null;
    if (before ? input.version !== before.version : input.version !== null) throw new MasterError(409, 'Data berubah. Muat ulang sebelum menyimpan.');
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
