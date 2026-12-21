import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent } from './master';
import { createLesson, saveLesson } from './lessons';
import { createPeriod } from './periods';
import { createHolidays } from './holidays';
import { tpqRecap } from './tpq-recap';

const shift = (date: string, days: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('rekap TPQ on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  it('reports each class per week, month and semester in percentages, with guru, santri to follow up and rapor', async () => {
    const id = randomUUID(), admin = `${id}-admin`, guru = `${id}-guru`, guru2 = `${id}-guru2`, wali = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [guru, 'guru'], [guru2, 'guru'], [wali, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    // A semester starting on a Monday early in a month, in a year no other test uses.
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    let monday = `${year}-02-02`;
    while (new Date(`${monday}T00:00:00Z`).getUTCDay() !== 1) monday = shift(monday, 1);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 2, startsOn: monday, endsOn: shift(monday, 60) });
    const a = await createClass(db, admin, { name: `${id} 1A` }), b = await createClass(db, admin, { name: `${id} 1B` });
    const kids: { id: string }[] = [];
    for (const name of ['Aisyah', 'Bilal', 'Umar']) kids.push(await createStudent(db, admin, { name: `${id} ${name}`, nis: '', classId: a.id, startsOn: monday }));
    const zahra = await createStudent(db, admin, { name: `${id} Zahra`, nis: '', classId: b.id, startsOn: monday });
    for (const [user, cls] of [[guru, a.id], [guru2, b.id]]) await db.query('insert into teacher_class (user_id, class_id) values ($1,$2)', [user, cls]);
    // Jadwal: 1A on Monday and Tuesday with guru, 1B on Wednesday with guru2. The second Tuesday is a hari libur.
    for (const [weekday, cls, user] of [[1, a.id, guru], [2, a.id, guru], [3, b.id, guru2]] as const)
      await db.query(`insert into schedule_slot (id, period_id, weekday, starts_at, ends_at, session, class_id, teacher_id) values ($1,$2,$3,'15:30','16:30',1,$4,$5)`, [randomUUID(), period.id, weekday, cls, user]);
    await createHolidays(db, admin, { periodId: period.id, holidays: [{ startsOn: shift(monday, 8), endsOn: shift(monday, 8), name: 'Libur rekap', kind: 'tpq' }] });

    const entry = (studentId: string, value: string) => value === 'H+' ? { studentId, attendance: 'Hadir', jilid: '2', page: 4, fluency: 'Lancar', adab: 'Baik' }
      : value === 'H-' ? { studentId, attendance: 'Hadir', jilid: '2', page: 4, fluency: 'Belum lancar', adab: 'Tidak baik' } : { studentId, attendance: value };
    const send = async (classId: string, date: string, students: { id: string }[], values: string[]) => {
      const lesson = await createLesson(db, admin, { classId, date, number: 1 }, '9999-12-31');
      await saveLesson(db, admin, lesson.id, { version: 1, state: 'submitted', entries: students.map((s, i) => entry(s.id, values[i])) });
    };
    await send(a.id, monday, kids, ['H+', 'H-', 'Alpa']);
    await send(a.id, shift(monday, 1), kids, ['H+', 'Sakit', 'Alpa']);
    await send(b.id, shift(monday, 2), [zahra], ['Izin']);
    await send(a.id, shift(monday, 7), kids, ['H+', 'Alpa', 'Alpa']);
    await db.query('insert into teacher_attendance (user_id, attendance_date, h, session1) values ($1,$2,true,true)', [guru, monday]);
    const today = shift(monday, 10); // second Thursday: 1B's second Wednesday is owed, 1A's second Tuesday is a holiday.

    for (const user of [guru, wali]) await expect(tpqRecap(db, user, { kind: 'Pekanan', date: monday }, today)).rejects.toMatchObject({ status: 403 });
    await expect(tpqRecap(db, admin, { kind: 'Tahunan', date: monday }, today)).rejects.toMatchObject({ status: 400 });
    await expect(tpqRecap(db, admin, { kind: 'Semester', periodId: randomUUID() }, today)).rejects.toMatchObject({ status: 404 });

    const mine = <T extends { id?: string; classId?: string }>(rows: T[]) => rows.filter(row => row.id === a.id || row.id === b.id || row.classId === a.id || row.classId === b.id);
    const week = await tpqRecap(db, admin, { kind: 'Pekanan', date: shift(monday, 2) }, today);
    expect(week).toMatchObject({ kind: 'Pekanan', start: monday, end: shift(monday, 6) });
    expect(mine(week.classes)).toEqual([
      expect.objectContaining({ id: a.id, name: a.name, teachers: [guru], students: 3, scheduledDays: 2, sentDays: 2, missingDays: 0,
        hadir: 3, izin: 0, sakit: 1, alpa: 2, records: 6, attendancePercent: 50, absentPercent: 50, fluencyPercent: 67, adabPercent: 67 }),
      expect.objectContaining({ id: b.id, teachers: [guru2], students: 1, scheduledDays: 1, sentDays: 1, missingDays: 0,
        hadir: 0, izin: 1, sakit: 0, alpa: 0, records: 1, attendancePercent: 0, absentPercent: 100, fluencyPercent: null, adabPercent: null })]);
    expect(week.teachers.filter((t: { id: string }) => t.id === guru || t.id === guru2)).toEqual([
      expect.objectContaining({ id: guru, scheduledDays: 2, hadir: 1, jam: 1, percent: 50 }),
      expect.objectContaining({ id: guru2, scheduledDays: 1, hadir: 0, jam: 0, percent: 0 })]);
    expect(mine(week.attention)).toEqual([]);

    const month = await tpqRecap(db, admin, { kind: 'Bulanan', date: monday }, today);
    expect(month.start).toBe(`${monday.slice(0, 7)}-01`);
    const monthA = mine(month.classes).find(c => c.id === a.id)!, monthB = mine(month.classes).find(c => c.id === b.id)!;
    expect(monthA).toMatchObject({ sentDays: 3, missingDays: 0, records: 9, hadir: 4, alpa: 4, attendancePercent: 44 });
    expect(monthB).toMatchObject({ sentDays: 1, missingDays: 1 });
    // Bilal: 1 of 3 present (33%); Umar: Alpa three times.
    expect(mine(month.attention)).toEqual([
      { studentId: kids[1].id, name: `${id} Bilal`, classId: a.id, className: a.name, records: 3, hadir: 1, alpa: 1, attendancePercent: 33 },
      { studentId: kids[2].id, name: `${id} Umar`, classId: a.id, className: a.name, records: 3, hadir: 0, alpa: 3, attendancePercent: 0 }]);
    expect(month.holidays).toEqual(expect.arrayContaining([{ startsOn: shift(monday, 8), endsOn: shift(monday, 8), name: 'Libur rekap', kind: 'tpq' }]));

    // Semester: the rapor state of each placed santri (latest revision), the average and predikat of the approved ones.
    const card = (studentId: string, state: string, average: number | null, grade: string | null) => db.query(`insert into report_card
      (id, student_id, class_id, student_name, student_nis, class_name, school_year, semester, period_start, period_end, revision, state, components,
       average_tenths, grade, attendance, approved_by, approved_at, created_by)
      values ($1,$2,$3,'x','x',$4,$5,2,$6,$7,1,$8,'[]'::jsonb,$9,$10,$11,$12,$13,$14)`,
      [randomUUID(), studentId, a.id, a.name, period.schoolYear, period.startsOn, period.endsOn, state, average, grade,
        state === 'approved' ? '{}' : null, state === 'approved' ? admin : null, state === 'approved' ? new Date() : null, admin]);
    await card(kids[0].id, 'approved', 885, 'A');
    await card(kids[1].id, 'draft', null, null);
    const semester = await tpqRecap(db, admin, { kind: 'Semester', periodId: period.id }, today);
    expect(semester).toMatchObject({ kind: 'Semester', start: period.startsOn, end: period.endsOn, period: { id: period.id } });
    expect(mine(semester.classes).find(c => c.id === a.id)).toMatchObject({ records: 9, attendancePercent: 44,
      rapor: { approved: 1, submitted: 0, inProgress: 1, missing: 1, averageTenths: 885, grades: { A: 1, B: 0, C: 0, D: 0 } } });
    expect(mine(semester.classes).find(c => c.id === b.id)).toMatchObject({ rapor: { approved: 0, inProgress: 0, missing: 1, averageTenths: null } });
  }, 30000);
});
