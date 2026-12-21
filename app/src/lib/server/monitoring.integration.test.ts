import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent } from './master';
import { createLesson, saveLesson } from './lessons';
import { createPeriod } from './periods';
import { adminMonitoring } from './monitoring';

const shift = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('admin daily monitoring on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('summarizes a day: lessons, santri, guru presensi, alpa, alpa beruntun and unsent scheduled days', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-guru`, helper = `${id}-helper`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [helper, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    // A semester that starts on a Monday, in a year no other test uses.
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    let monday = `${year}-01-05`;
    while (new Date(`${monday}T00:00:00Z`).getUTCDay() !== 1) monday = shift(monday, 1);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: monday, endsOn: shift(monday, 60) });
    const cls = await createClass(db, admin, { name: `${id} 2A` });
    const students: { id: string }[] = [];
    for (const name of ['Rafi', 'Salma', 'Umar']) students.push(await createStudent(db, admin, { name: `${id} ${name}`, nis: '', classId: cls.id, startsOn: monday }));
    await db.query('insert into teacher_class (user_id, class_id) values ($1,$2)', [teacher, cls.id]);
    // Jadwal: Monday session 1, Tuesday sessions 1 and 2, all with the same guru.
    for (const [weekday, session, start] of [[1, 1, '15:30'], [2, 1, '15:30'], [2, 2, '16:45']] as const)
      await db.query(`insert into schedule_slot (id, period_id, weekday, starts_at, ends_at, session, class_id, teacher_id) values ($1,$2,$3,$4::time,$4::time + interval '1 hour',$5,$6,$7)`,
        [randomUUID(), period.id, weekday, start, session, cls.id, teacher]);
    const hadir = { attendance: 'Hadir', jilid: '1', page: 3, fluency: 'Lancar', adab: 'Baik' };
    const send = async (date: string, states: string[], state = 'submitted') => {
      const lesson = await createLesson(db, admin, { classId: cls.id, date, number: 1 }, '9999-12-31');
      await saveLesson(db, admin, lesson.id, { version: 1, state, entries: students.map((s, i) => states[i] === 'Hadir' ? { studentId: s.id, ...hadir } : { studentId: s.id, attendance: states[i] }) });
    };
    await send(monday, ['Hadir', 'Alpa', 'Izin']);
    await send(shift(monday, 1), ['Hadir', 'Hadir', 'Hadir'], 'draft');
    await send(shift(monday, 7), ['Hadir', 'Alpa', 'Sakit']);
    const day = shift(monday, 14);
    await send(day, ['Alpa', 'Alpa', 'Hadir']);
    // The helper filled presensi without a schedule; the scheduled guru has not.
    await db.query('insert into teacher_attendance (user_id, attendance_date, h, session1) values ($1,$2,true,true)', [helper, day]);

    await expect(adminMonitoring(db, teacher, day)).rejects.toMatchObject({ status: 403 });
    await expect(adminMonitoring(db, guardian, day)).rejects.toMatchObject({ status: 403 });
    const result = await adminMonitoring(db, admin, day);
    expect(result.period).toMatchObject({ id: period.id });
    expect(result.students).toEqual({ hadir: 1, izin: 0, sakit: 0, alpa: 2 });
    expect(result.classes[cls.id]).toEqual({ hadir: 1, total: 3 });
    expect(result.absent.map((row: { name: string }) => row.name).sort()).toEqual([`${id} Rafi`, `${id} Salma`]);
    // Salma: Alpa at the last three sent meetings; Rafi only once.
    expect(result.streaks.filter((row: { className: string }) => row.className === cls.name)).toEqual([
      expect.objectContaining({ studentId: students[1].id, name: `${id} Salma`, className: cls.name, count: 3, since: monday })]);
    const mine = result.teachers.filter((row: { id: string }) => row.id === teacher || row.id === helper);
    // Sorted by name ("…-guru" before "…-helper"): the scheduled guru without presensi, then the unscheduled one with it.
    expect(mine).toEqual([
      expect.objectContaining({ id: teacher, name: teacher, sessions: [1], classes: [cls.name], record: null }),
      expect.objectContaining({ id: helper, sessions: [], classes: [], record: expect.objectContaining({ h: true, session1: true }) })
    ]);
    // Scheduled days of the semester before this day without a sent lesson; the draft day is marked.
    expect(result.backlog.filter((row: { classId: string }) => row.classId === cls.id)).toEqual([
      { date: shift(monday, 8), classId: cls.id, className: cls.name, teachers: [teacher], draft: false },
      { date: shift(monday, 1), classId: cls.id, className: cls.name, teachers: [teacher], draft: true }
    ]);
    // Outside any semester there is no jadwal, so no backlog.
    const outside = await adminMonitoring(db, admin, shift(monday, 120));
    expect(outside.period).toBeNull();
    expect(outside.backlog.filter((row: { classId: string }) => row.classId === cls.id)).toEqual([]);
    await expect(adminMonitoring(db, admin, 'kemarin')).rejects.toMatchObject({ status: 400 });
  }, 30000);
});
