import type { Pool } from 'pg';
import { adminTransaction, validDate } from './master';
import { holidayOn, holidayReminder, onHoliday } from './holidays';
import { openAttendanceMonths } from './teacher-records';

// Admin "Pemantauan harian" for one date: santri attendance of the sent lessons, guru presensi against the Jadwal KBM,
// santri to follow up (Alpa that day, Alpa at their last 3+ sent meetings) and the scheduled class days of the
// semester before this date that still have no sent lesson (tunggakan). A hari libur is never scheduled: no guru is
// expected that day and it is never owed. Lesson status per class comes from dashboardTasks.
export const STREAK_MIN = 3;
const BACKLOG_LIMIT = 500;

export async function adminMonitoring(db: Pool, actorId: string, dateValue: unknown) {
  const date = validDate(dateValue);
  return adminTransaction(db, actorId, async client => {
    const period = (await client.query(`select id, starts_on::text as "startsOn", ends_on::text as "endsOn" from academic_period
      where starts_on <= $1::date and ends_on >= $1::date order by starts_on desc, id limit 1`, [date])).rows[0] ?? null;
    const holiday = await holidayOn(client, date);

    const entries = await client.query(`select l.class_id as "classId", e.attendance, e.student_id as "studentId", e.student_name as name, c.name as "className"
      from lesson_entry e join lesson_session l on l.id = e.session_id join school_class c on c.id = l.class_id
      where l.state = 'submitted' and l.session_date = $1::date and e.attendance is not null`, [date]);
    const students = { hadir: 0, izin: 0, sakit: 0, alpa: 0 };
    const classes: Record<string, { hadir: number; total: number }> = {};
    const absent: { studentId: string; name: string; className: string }[] = [];
    for (const row of entries.rows) {
      const key = row.attendance.toLowerCase() as keyof typeof students;
      students[key]++;
      const cls = classes[row.classId] ??= { hadir: 0, total: 0 };
      cls.total++; if (row.attendance === 'Hadir') cls.hadir++;
      if (row.attendance === 'Alpa') absent.push({ studentId: row.studentId, name: row.name, className: row.className });
    }
    absent.sort((a, b) => a.className.localeCompare(b.className) || a.name.localeCompare(b.name));

    // Each active santri's sent meetings up to this date, newest first; the leading run of Alpa is the streak.
    const streaks = (await client.query(`with ranked as (
        select e.student_id, l.session_date, e.attendance, l.class_id,
          row_number() over (partition by e.student_id order by l.session_date desc, l.number desc, l.id desc) as rn
        from lesson_entry e join lesson_session l on l.id = e.session_id join student s on s.id = e.student_id and s.active
        where l.state = 'submitted' and l.session_date <= $1::date and e.attendance is not null
      ), runs as (
        select student_id, coalesce(min(rn) filter (where attendance <> 'Alpa'), max(rn) + 1) - 1 as count from ranked group by student_id
      )
      select r.student_id as "studentId", s.name, c.name as "className", r.count::int as count, first.session_date::text as since
      from runs r join student s on s.id = r.student_id
      join ranked first on first.student_id = r.student_id and first.rn = r.count
      join ranked latest on latest.student_id = r.student_id and latest.rn = 1 join school_class c on c.id = latest.class_id
      where r.count >= $2 order by r.count desc, c.name, s.name`, [date, STREAK_MIN])).rows;

    // Guru with a class in the Jadwal KBM on this weekday, and any guru who filled presensi for the date.
    const teachers = (await client.query(`with scheduled as (
        select s.teacher_id, array_agg(distinct s.session) filter (where s.session is not null) as sessions, array_agg(distinct c.name) as classes
        from schedule_slot s join school_class c on c.id = s.class_id
        where s.period_id = $2 and s.teacher_id is not null and s.weekday = extract(isodow from $1::date) and not ${onHoliday('$1::date')} group by s.teacher_id
      ), present as (select user_id from teacher_attendance where attendance_date = $1::date)
      select u.id, u.name, tp.gender, coalesce(sc.sessions, '{}') as sessions, coalesce(sc.classes, '{}') as classes,
        case when a.user_id is null then null else json_build_object('h', a.h, 'session1', a.session1, 'session2', a.session2, 'session3', a.session3, 'ev', a.ev, 'tb', a.tb) end as record
      from "user" u join user_role r on r.user_id = u.id and r.enabled and r.role = 'guru'
      left join scheduled sc on sc.teacher_id = u.id left join teacher_attendance a on a.user_id = u.id and a.attendance_date = $1::date
      left join teacher_profile tp on tp.user_id = u.id
      where sc.teacher_id is not null or a.user_id is not null order by u.name, u.id`, [date, period?.id ?? null])).rows
      .map(row => ({ ...row, sessions: [...row.sessions].sort((a: number, b: number) => a - b), classes: [...row.classes].sort() }));

    // Tunggakan: every scheduled day of this semester before the date, for an active class with santri placed that day,
    // without a sent lesson. A draft on that day is marked.
    const backlog = period ? (await client.query(`select d::date::text as date, c.id as "classId", c.name as "className",
        coalesce(array_agg(distinct u.name) filter (where u.name is not null), '{}') as teachers,
        exists (select 1 from lesson_session l where l.class_id = c.id and l.session_date = d::date and l.state = 'draft') as draft
      from generate_series($2::date, $1::date - 1, interval '1 day') d
      join schedule_slot s on s.period_id = $3 and s.class_id is not null and s.weekday = extract(isodow from d)
      join school_class c on c.id = s.class_id and c.active
      left join "user" u on u.id = s.teacher_id
      where not ${onHoliday('d::date')}
        and exists (select 1 from class_enrollment e where e.class_id = c.id and e.starts_on <= d::date and (e.ends_on is null or e.ends_on >= d::date))
        and not exists (select 1 from lesson_session l where l.class_id = c.id and l.session_date = d::date and l.state = 'submitted')
      group by d, c.id, c.name order by d desc, c.name, c.id limit $4`, [date, period.startsOn, period.id, BACKLOG_LIMIT + 1])).rows : [];
    for (const row of backlog) row.teachers.sort();

    return { date, period, holiday, students, classes, absent, streaks, teachers, holidayReminder: await holidayReminder(client, date),
      presensiOpenMonths: await openAttendanceMonths(client),
      backlog: backlog.slice(0, BACKLOG_LIMIT), backlogMore: backlog.length > BACKLOG_LIMIT };
  });
}
