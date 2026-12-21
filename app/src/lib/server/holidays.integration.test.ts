import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent } from './master';
import { createLesson, dashboardTasks, saveLesson } from './lessons';
import { createPeriod } from './periods';
import { adminMonitoring } from './monitoring';
import { getSchedule } from './schedule';
import { teacherAttendance } from './teacher-records';
import { createHolidays, deleteHoliday, holidayCalendar, updateHoliday } from './holidays';

const shift = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('hari libur on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  async function users(id: string) {
    const admin = `${id}-admin`, teacher = `${id}-guru`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    return { admin, teacher, guardian };
  }
  // A semester starting on a Monday in a year no other test uses.
  async function semester(admin: string, id: string) {
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    let monday = `${year}-02-02`;
    while (new Date(`${monday}T00:00:00Z`).getUTCDay() !== 1) monday = shift(monday, 1);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: monday, endsOn: shift(monday, 60) });
    return { period, monday, year };
  }

  it('lets only an admin keep the hari libur of a semester, validated and audited', async () => {
    const id = randomUUID(), { admin, teacher, guardian } = await users(id);
    const { period, monday, year } = await semester(admin, id);
    for (const user of [teacher, guardian]) {
      await expect(holidayCalendar(db, user, period.id)).rejects.toMatchObject({ status: 403 });
      await expect(createHolidays(db, user, { periodId: period.id, holidays: [{ startsOn: monday, endsOn: monday, name: 'Libur', kind: 'tpq' }] })).rejects.toMatchObject({ status: 403 });
    }
    const bad = (holiday: Record<string, unknown>) => createHolidays(db, admin, { periodId: period.id, holidays: [{ startsOn: monday, endsOn: monday, name: 'Libur', kind: 'tpq', ...holiday }] });
    await expect(bad({ name: ' ' })).rejects.toMatchObject({ status: 400 });
    await expect(bad({ kind: 'bebas' })).rejects.toMatchObject({ status: 400 });
    await expect(bad({ endsOn: shift(monday, -1) })).rejects.toMatchObject({ status: 400 });
    await expect(bad({ startsOn: shift(monday, -1) })).rejects.toMatchObject({ status: 400, message: expect.stringContaining('semester') });
    await expect(bad({ endsOn: shift(monday, 61) })).rejects.toMatchObject({ status: 400 });

    const { created } = await createHolidays(db, admin, { periodId: period.id, holidays: [
      { startsOn: shift(monday, 14), endsOn: shift(monday, 18), name: '  Libur pertengahan semester ', kind: 'tpq' },
      { startsOn: shift(monday, 2), endsOn: shift(monday, 2), name: 'Libur nasional uji', kind: 'nasional' }] });
    expect(created.map(h => h.name)).toEqual(['Libur pertengahan semester', 'Libur nasional uji']);
    let calendar = await holidayCalendar(db, admin, period.id);
    expect(calendar.period).toMatchObject({ id: period.id });
    expect(calendar.holidays).toEqual([
      { id: created[1].id, startsOn: shift(monday, 2), endsOn: shift(monday, 2), name: 'Libur nasional uji', kind: 'nasional', lessons: 0, skbChange: null },
      { id: created[0].id, startsOn: shift(monday, 14), endsOn: shift(monday, 18), name: 'Libur pertengahan semester', kind: 'tpq', lessons: 0, skbChange: null }]);
    // No SKB list exists for that year: no suggestions, and the year is named.
    expect(calendar.suggestions).toEqual([]);
    expect(calendar.missingYears).toEqual([year]);

    await updateHoliday(db, admin, created[1].id, { periodId: period.id, startsOn: shift(monday, 3), endsOn: shift(monday, 4), name: 'Libur diganti', kind: 'cuti' });
    await expect(updateHoliday(db, teacher, created[1].id, { periodId: period.id, startsOn: monday, endsOn: monday, name: 'x', kind: 'tpq' })).rejects.toMatchObject({ status: 403 });
    await expect(updateHoliday(db, admin, randomUUID(), { periodId: period.id, startsOn: monday, endsOn: monday, name: 'x', kind: 'tpq' })).rejects.toMatchObject({ status: 404 });
    await deleteHoliday(db, admin, created[0].id);
    await expect(deleteHoliday(db, teacher, created[1].id)).rejects.toMatchObject({ status: 403 });
    calendar = await holidayCalendar(db, admin, period.id);
    expect(calendar.holidays).toEqual([{ id: created[1].id, startsOn: shift(monday, 3), endsOn: shift(monday, 4), name: 'Libur diganti', kind: 'cuti', lessons: 0, skbChange: null }]);
    const audit = await db.query('select holiday_id, action from holiday_audit where actor_id = $1 order by created_at, action', [admin]);
    expect(audit.rows.map(r => r.action).sort()).toEqual(['holiday_created', 'holiday_created', 'holiday_deleted', 'holiday_updated']);
  }, 30000);

  it('offers the SKB days of a 2027 semester not yet kept, and a kept one leaves the suggestions', async () => {
    const id = randomUUID(), { admin } = await users(id);
    const year = 3000 + parseInt(id.slice(0, 4), 16) % 5000;
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 2, startsOn: '2027-03-01', endsOn: '2027-03-31' });
    const before = await holidayCalendar(db, admin, period.id);
    expect(before.missingYears).toEqual([]);
    const nyepi = before.suggestions.find(s => s.startsOn === '2027-03-08');
    // Nyepi might be kept already by an earlier run on this database; then it is simply not offered.
    const kept = before.holidays.find(h => h.startsOn <= '2027-03-08' && h.endsOn >= '2027-03-08');
    expect(!!nyepi !== !!kept).toBe(true);
    if (nyepi) {
      expect(nyepi).toEqual({ startsOn: '2027-03-08', endsOn: '2027-03-08', name: 'Hari Suci Nyepi (Tahun Baru Saka 1949)', kind: 'nasional' });
      const { created } = await createHolidays(db, admin, { periodId: period.id, holidays: [nyepi] });
      const after = await holidayCalendar(db, admin, period.id);
      expect(after.suggestions.find(s => s.startsOn === '2027-03-08')).toBeUndefined();
      expect(after.suggestions.length).toBe(before.suggestions.length - 1);
      await deleteHoliday(db, admin, created[0].id);
    }
  }, 30000);

  it('takes hari libur out of the Jadwal KBM: tunggakan, Hari ini, guru presensi and the wali schedule', async () => {
    const id = randomUUID(), { admin, teacher, guardian } = await users(id);
    const { period, monday } = await semester(admin, id);
    const cls = await createClass(db, admin, { name: `${id} 3A` });
    const student = await createStudent(db, admin, { name: `${id} Rafi`, nis: '', classId: cls.id, startsOn: monday });
    await db.query('insert into teacher_class (user_id, class_id) values ($1,$2)', [teacher, cls.id]);
    await db.query('insert into guardian_student (user_id, student_id) values ($1,$2)', [guardian, student.id]);
    // Jadwal: Monday and Tuesday, session 1.
    for (const weekday of [1, 2]) await db.query(`insert into schedule_slot (id, period_id, weekday, starts_at, ends_at, session, class_id, teacher_id) values ($1,$2,$3,'15:30','16:30',1,$4,$5)`,
      [randomUUID(), period.id, weekday, cls.id, teacher]);
    const tuesday = shift(monday, 1), nextMonday = shift(monday, 7);
    const { created } = await createHolidays(db, admin, { periodId: period.id, holidays: [{ startsOn: tuesday, endsOn: tuesday, name: 'Libur uji', kind: 'tpq' }] });
    // A kelas pengganti is still allowed on the holiday, and is counted for that holiday.
    const lesson = await createLesson(db, admin, { classId: cls.id, date: tuesday, number: 1 }, '9999-12-31');
    await saveLesson(db, admin, lesson.id, { version: 1, state: 'submitted', entries: [{ studentId: student.id, attendance: 'Izin' }] });
    expect((await holidayCalendar(db, admin, period.id)).holidays).toEqual([expect.objectContaining({ id: created[0].id, lessons: 1 })]);

    // Tunggakan before next Monday: Monday only; the Tuesday holiday is not owed.
    const monitoring = await adminMonitoring(db, admin, nextMonday);
    expect(monitoring.backlog.filter((row: { classId: string }) => row.classId === cls.id).map((row: { date: string }) => row.date)).toEqual([monday]);
    expect(monitoring.holiday).toBeNull();
    // On the holiday itself: named, and the scheduled guru is not expected.
    const onHoliday = await adminMonitoring(db, admin, tuesday);
    expect(onHoliday.holiday).toEqual({ name: 'Libur uji', kind: 'tpq' });
    expect(onHoliday.teachers.filter((row: { id: string }) => row.id === teacher)).toEqual([]);

    const tasks = await dashboardTasks(db, teacher, tuesday);
    expect(tasks.holiday).toEqual({ name: 'Libur uji', kind: 'tpq' });
    expect(tasks.today.find((row: { id: string }) => row.id === cls.id)).toMatchObject({ schedule: [] });
    expect((await dashboardTasks(db, teacher, monday)).holiday).toBeNull();

    const presensi = await teacherAttendance(db, teacher, teacher, tuesday, tuesday);
    expect(presensi.scheduledSessions).toEqual([]);
    const day = presensi.month.weeks.flatMap(w => w.days).find(d => d.date === tuesday);
    expect(day).toMatchObject({ scheduled: false, holiday: 'Libur uji' });
    expect(presensi.month.weeks.flatMap(w => w.days).find(d => d.date === monday)).toMatchObject({ scheduled: true, holiday: null });

    for (const user of [admin, teacher, guardian]) {
      const schedule = await getSchedule(db, user, period.id);
      expect(schedule.holidays).toEqual([{ startsOn: tuesday, endsOn: tuesday, name: 'Libur uji', kind: 'tpq' }]);
    }
  }, 30000);

  it('reminds the admin of semesters without an SKB list and of kept national days the SKB no longer has', async () => {
    const id = randomUUID(), { admin, teacher } = await users(id);
    const { year } = await semester(admin, id);
    // A kept cuti bersama on a 2027 date that is not in the SKB list (as after a revision), and one that still matches.
    const moved = `${id}-moved`, kept = `${id}-kept`;
    await db.query(`insert into holiday (id, starts_on, ends_on, name, kind) values ($1, '2027-07-07', '2027-07-07', $3, 'cuti'), ($2, '2027-08-17', '2027-08-17', 'Proklamasi Kemerdekaan', 'nasional')`, [moved, kept, `Cuti uji ${id}`]);
    try {
      const { holidayReminder } = await adminMonitoring(db, admin, '2026-12-21');
      expect(holidayReminder.missingYears).toEqual(expect.arrayContaining([year]));
      expect(holidayReminder.missingYears).not.toContain(2027);
      expect(holidayReminder.changed).toContainEqual({ name: `Cuti uji ${id}`, startsOn: '2027-07-07', endsOn: '2027-07-07', note: '7 Juli 2027 tidak ada di daftar SKB terbaru.' });
      expect(holidayReminder.changed.map((row: { name: string }) => row.name)).not.toContain('Proklamasi Kemerdekaan');
      await expect(adminMonitoring(db, teacher, '2026-12-21')).rejects.toMatchObject({ status: 403 });
    } finally {
      await db.query('delete from holiday where id = any($1)', [[moved, kept]]);
    }
  });
});
