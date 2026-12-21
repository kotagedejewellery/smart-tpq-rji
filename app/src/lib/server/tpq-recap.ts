import type { Pool } from 'pg';
import { adminTransaction, MasterError, requiredText, validDate } from './master';
import { reportBounds } from './lessons';
import { holidayDates, onHoliday, periodHolidays } from './holidays';
import { jakartaToday } from './teacher-records';

// Rekap TPQ (admin): one week, month or semester for the whole TPQ, per class in percentages, for the Mudir.
// Only sent lessons count. A scheduled day = a Jadwal KBM weekday inside its semester, not a hari libur, with santri
// placed that day; it is owed (tunggakan) once it is before today without a sent lesson. Percentages are whole
// numbers and null without a denominator: kehadiran = Hadir ÷ catatan, tidak hadir = Izin + Sakit + Alpa ÷ catatan,
// kelancaran = Lancar ÷ Hadir dinilai, adab = Baik ÷ Hadir dinilai.
export const ATTENTION_PERCENT = 70, ATTENTION_ALPA = 3, ATTENTION_MIN_RECORDS = 3;
export const recapKinds = ['Pekanan', 'Bulanan', 'Semester'] as const;
export type RecapKind = typeof recapKinds[number];

const percent = (part: number, whole: number) => whole ? Math.round(100 * part / whole) : null;
const shift = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const isoWeekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() || 7;

type Counts = { records: number; hadir: number; izin: number; sakit: number; alpa: number; lancar: number; dinilai: number; baik: number; adabDinilai: number };
const rates = (c: Counts) => ({ attendancePercent: percent(c.hadir, c.records), absentPercent: percent(c.izin + c.sakit + c.alpa, c.records),
  fluencyPercent: percent(c.lancar, c.dinilai), adabPercent: percent(c.baik, c.adabDinilai) });

export async function tpqRecap(db: Pool, actorId: string, input: { kind?: unknown; date?: unknown; periodId?: unknown }, today = jakartaToday()) {
  if (typeof input.kind !== 'string' || !(recapKinds as readonly string[]).includes(input.kind)) throw new MasterError(400, 'Jenis rekap tidak valid.');
  const kind = input.kind as RecapKind;
  return adminTransaction(db, actorId, async client => {
    let start: string, end: string, period: { id: string; schoolYear: string; semester: number; startsOn: string; endsOn: string } | null = null;
    if (kind === 'Semester') {
      period = (await client.query(`select id, school_year as "schoolYear", semester, starts_on::text as "startsOn", ends_on::text as "endsOn"
        from academic_period where id = $1`, [requiredText(input.periodId, 'Semester', 100)])).rows[0] ?? null;
      if (!period) throw new MasterError(404, 'Semester tidak ditemukan.');
      start = period.startsOn; end = shift(period.endsOn, 1);
    } else ({ start, end } = reportBounds(validDate(input.date), kind));
    const last = shift(end, -1);

    const placed = (alias: string) => `${alias}.starts_on < $2::date and (${alias}.ends_on is null or ${alias}.ends_on >= $1::date)`;
    const classes = (await client.query(`with classes as (
        select c.id, c.name, c.cohort_id, c.homeroom_teacher_id from school_class c
        where exists (select 1 from class_enrollment e where e.class_id = c.id and ${placed('e')})
          or exists (select 1 from lesson_session l where l.class_id = c.id and l.state = 'submitted' and l.session_date >= $1::date and l.session_date < $2::date)
      ), days as (
        select c.id as class_id, d::date as day from classes c cross join generate_series($1::date, $2::date - 1, interval '1 day') d
        where exists (select 1 from schedule_slot s join academic_period p on p.id = s.period_id
            where s.class_id = c.id and s.weekday = extract(isodow from d) and d::date between p.starts_on and p.ends_on)
          and not ${onHoliday('d::date')}
          and exists (select 1 from class_enrollment e where e.class_id = c.id and e.starts_on <= d::date and (e.ends_on is null or e.ends_on >= d::date))
      ), sent as (
        select distinct class_id, session_date as day from lesson_session where state = 'submitted' and session_date >= $1::date and session_date < $2::date
      )
      select c.id, c.name, h.name as "cohortName", hr.name as "homeroomName",
        coalesce((select array_agg(u.name order by u.name) from teacher_class t join "user" u on u.id = t.user_id where t.class_id = c.id), '{}') as teachers,
        (select count(distinct e.student_id) from class_enrollment e where e.class_id = c.id and ${placed('e')})::int as students,
        (select count(*) from days where days.class_id = c.id)::int as "scheduledDays",
        (select count(*) from sent where sent.class_id = c.id)::int as "sentDays",
        (select count(*) from days where days.class_id = c.id and days.day < $3::date
          and not exists (select 1 from sent where sent.class_id = c.id and sent.day = days.day))::int as "missingDays",
        st.records, st.hadir, st.izin, st.sakit, st.alpa, st.lancar, st.dinilai, st.baik, st."adabDinilai"
      from classes c left join cohort h on h.id = c.cohort_id left join "user" hr on hr.id = c.homeroom_teacher_id
      cross join lateral (select count(*)::int as records,
          count(*) filter (where e.attendance = 'Hadir')::int as hadir, count(*) filter (where e.attendance = 'Izin')::int as izin,
          count(*) filter (where e.attendance = 'Sakit')::int as sakit, count(*) filter (where e.attendance = 'Alpa')::int as alpa,
          count(*) filter (where e.attendance = 'Hadir' and e.fluency = 'Lancar')::int as lancar,
          count(*) filter (where e.attendance = 'Hadir' and e.fluency in ('Lancar', 'Belum lancar'))::int as dinilai,
          count(*) filter (where e.attendance = 'Hadir' and e.adab = 'Baik')::int as baik,
          count(*) filter (where e.attendance = 'Hadir' and e.adab in ('Baik', 'Tidak baik'))::int as "adabDinilai"
        from lesson_session l join lesson_entry e on e.session_id = l.id
        where l.class_id = c.id and l.state = 'submitted' and l.session_date >= $1::date and l.session_date < $2::date and e.attendance is not null) st
      order by c.name, c.id`, [start, end, today])).rows;

    const totals = classes.reduce((sum, c) => { for (const key of Object.keys(sum) as (keyof typeof sum)[]) sum[key] += c[key]; return sum; },
      { scheduledDays: 0, sentDays: 0, missingDays: 0, records: 0, hadir: 0, izin: 0, sakit: 0, alpa: 0, lancar: 0, dinilai: 0, baik: 0, adabDinilai: 0 });
    const students = (await client.query(`select count(distinct e.student_id)::int as count from class_enrollment e where ${placed('e')}`, [start, end])).rows[0].count;

    // Guru: hari mengajar per Jadwal KBM in the range (hari libur left out) against days with H; jam = Sesi 1–3, EV, TB.
    const teachers = (await client.query(`select u.id, u.name, tp.gender from user_role r join "user" u on u.id = r.user_id
      left join teacher_profile tp on tp.user_id = u.id where r.role = 'guru' and r.enabled order by u.name, u.id`)).rows as { id: string; name: string; gender: string | null }[];
    const slots = (await client.query(`select s.teacher_id as "teacherId", p.starts_on::text as "startsOn", p.ends_on::text as "endsOn", array_agg(distinct s.weekday) as weekdays
      from schedule_slot s join academic_period p on p.id = s.period_id where s.teacher_id is not null and p.starts_on < $2::date and p.ends_on >= $1::date
      group by s.teacher_id, p.id`, [start, end])).rows as { teacherId: string; startsOn: string; endsOn: string; weekdays: number[] }[];
    const presence = new Map((await client.query(`select user_id as id, count(*) filter (where h)::int as hadir,
        sum((session1 is true)::int + (session2 is true)::int + (session3 is true)::int + (ev is true)::int + (tb is true)::int)::int as jam
      from teacher_attendance where attendance_date >= $1::date and attendance_date < $2::date group by user_id`, [start, end])).rows.map(r => [r.id, r]));
    const holidays = await holidayDates(client, start, last);
    const dates: string[] = [];
    for (let d = start; d < end; d = shift(d, 1)) if (!holidays.has(d)) dates.push(d);
    const teacherRows = teachers.map(t => {
      const own = slots.filter(s => s.teacherId === t.id);
      const scheduledDays = dates.filter(d => own.some(s => s.startsOn <= d && s.endsOn >= d && s.weekdays.includes(isoWeekday(d)))).length;
      const hadir = presence.get(t.id)?.hadir ?? 0, jam = presence.get(t.id)?.jam ?? 0;
      return { ...t, scheduledDays, hadir, jam, percent: percent(hadir, scheduledDays) };
    });

    // Santri to follow up: kehadiran under 70% (from 3 records) or Alpa 3+ times; shown in the class of their latest lesson.
    const attention = (await client.query(`select x.student_id as "studentId", s.name, c.id as "classId", c.name as "className", x.records, x.hadir, x.alpa
      from (select e.student_id, count(*)::int as records, count(*) filter (where e.attendance = 'Hadir')::int as hadir,
          count(*) filter (where e.attendance = 'Alpa')::int as alpa, (array_agg(l.class_id order by l.session_date desc, l.number desc))[1] as class_id
        from lesson_entry e join lesson_session l on l.id = e.session_id
        where l.state = 'submitted' and l.session_date >= $1::date and l.session_date < $2::date and e.attendance is not null group by e.student_id) x
      join student s on s.id = x.student_id and s.active join school_class c on c.id = x.class_id
      where (x.records >= $3 and x.hadir * 100 < $4 * x.records) or x.alpa >= $5
      order by c.name, s.name, s.id`, [start, end, ATTENTION_MIN_RECORDS, ATTENTION_PERCENT, ATTENTION_ALPA])).rows
      .map(row => ({ ...row, attendancePercent: percent(row.hadir, row.records) }));

    // Semester: rapor of the santri placed, by the latest revision; a santri without one counts in their last class.
    let rapor = new Map<string, unknown>();
    if (period) {
      const rows = (await client.query(`with latest as (
          select distinct on (r.student_id) r.student_id, r.class_id, r.state, r.average_tenths, r.grade from report_card r
          where r.school_year = $3 and r.semester = $4 order by r.student_id, r.revision desc
        ), last_class as (
          select distinct on (e.student_id) e.student_id, e.class_id from class_enrollment e where ${placed('e')} order by e.student_id, e.starts_on desc
        )
        select c.id,
          (select count(*) from latest l where l.class_id = c.id and l.state = 'approved')::int as approved,
          (select count(*) from latest l where l.class_id = c.id and l.state = 'submitted')::int as submitted,
          (select count(*) from latest l where l.class_id = c.id and l.state in ('draft', 'returned'))::int as "inProgress",
          (select count(*) from last_class p where p.class_id = c.id and not exists (select 1 from latest l where l.student_id = p.student_id))::int as missing,
          (select round(avg(l.average_tenths))::int from latest l where l.class_id = c.id and l.state = 'approved') as "averageTenths",
          (select json_build_object('A', count(*) filter (where grade = 'A'), 'B', count(*) filter (where grade = 'B'), 'C', count(*) filter (where grade = 'C'), 'D', count(*) filter (where grade = 'D'))
            from latest l where l.class_id = c.id and l.state = 'approved') as grades
        from school_class c where c.id = any($5)`, [start, end, period.schoolYear, period.semester, classes.map(c => c.id)])).rows;
      rapor = new Map(rows.map(({ id, ...row }) => [id, row]));
    }

    return { kind, start, end: last, period, today,
      summary: { classes: classes.length, students, scheduledDays: totals.scheduledDays, sentDays: totals.sentDays, missingDays: totals.missingDays,
        hadir: totals.hadir, izin: totals.izin, sakit: totals.sakit, alpa: totals.alpa, records: totals.records, ...rates(totals) },
      classes: classes.map(({ lancar, dinilai, baik, adabDinilai, ...c }) => ({ ...c, ...rates({ ...c, lancar, dinilai, baik, adabDinilai }),
        ...(period ? { rapor: rapor.get(c.id) } : {}) })),
      teachers: teacherRows, attention, holidays: await periodHolidays(client, start, last),
      thresholds: { percent: ATTENTION_PERCENT, alpa: ATTENTION_ALPA, minRecords: ATTENTION_MIN_RECORDS } };
  });
}
