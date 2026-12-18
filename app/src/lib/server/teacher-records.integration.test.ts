import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { saveTeacherAttendance, saveWorkSchedule, teacherAttendance, teacherMonthRecap } from './teacher-records';

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('teacher attendance on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('allows admin edits, teacher self-read only, and rejects invalid time and stale changes', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, other = `${id}-other`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [other, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const row = { teacherId: teacher, date: '2026-11-30', version: null, h: true, session1: true, session2: false, session3: false, ev: true, tb: false, arrival: '08:00', departure: '10:30' };
    await expect(saveTeacherAttendance(db, teacher, row)).rejects.toMatchObject({ status: 403 });
    await expect(saveTeacherAttendance(db, admin, { ...row, departure: '08:00' })).rejects.toMatchObject({ status: 400 });
    await saveTeacherAttendance(db, admin, { ...row, note: 'Izin kegiatan' });
    await expect(teacherAttendance(db, other, teacher, row.date)).rejects.toMatchObject({ status: 403 });
    const report = await teacherAttendance(db, teacher, teacher, row.date);
    expect(report.current.note).toBe('Izin kegiatan');
    expect(report.summary).toMatchObject({ h: 1, session1: 1, ev: 1, activities: 2 });
    expect(report.weeklyMinutes).toBe(150);
    expect(report.estimatedFourWeeksMinutes).toBe(600);
    await expect(saveTeacherAttendance(db, admin, row)).rejects.toMatchObject({ status: 409 });
    await saveTeacherAttendance(db, admin, { ...row, version: 1, arrival: '23:30', departure: '00:15' });
    const updated = await teacherAttendance(db, admin, teacher, row.date);
    expect(updated.weeklyMinutes).toBe(45);
    expect(updated.current.note).toBe('Izin kegiatan');
    expect((await db.query('select count(*)::int as n from teacher_attendance_audit where teacher_id = $1', [teacher])).rows[0].n).toBe(2);
    expect((await db.query('select after_data from teacher_attendance_audit where teacher_id = $1 order by created_at desc limit 1', [teacher])).rows[0].after_data.note).toBe('Izin kegiatan');
  });

  it('lets a guru check their own presensi for today only, keeps jam datang/pulang for admin, and recaps the month against Jadwal KBM', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, other = `${id}-other`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [other, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    // Teaching Senin and Rabu from 3 Juli 2025: Juli has 8 such days (2, 7, 9, 14, 16, 21, 23, 28, 30 minus 2 Juli).
    await db.query('insert into school_class (id, name) values ($1, $1)', [`${id}-class`]);
    await db.query(`insert into academic_period (id, school_year, semester, starts_on, ends_on) values ($1, $1, 1, '2025-07-03', '2025-12-20')`, [`${id}-p`]);
    for (const weekday of [1, 3, 3]) await db.query(`insert into schedule_slot (id, period_id, weekday, starts_at, ends_at, session, class_id, teacher_id) values ($1,$2,$3,'15:30','16:30',1,$4,$5)`, [randomUUID(), `${id}-p`, weekday, `${id}-class`, teacher]);
    const today = '2025-07-14', row = { teacherId: teacher, date: today, version: null, h: true, session1: true, session2: true, session3: false, ev: true, tb: false, note: 'Sesi 3 diganti' };
    await expect(saveTeacherAttendance(db, teacher, { ...row, date: '2025-07-09' }, today)).rejects.toMatchObject({ status: 403, message: 'Guru hanya dapat mengisi presensi hari ini.' });
    await expect(saveTeacherAttendance(db, other, row, today)).rejects.toMatchObject({ status: 403 });
    await saveTeacherAttendance(db, admin, { ...row, date: '2025-07-09', h: true, session1: true, session2: false, ev: false, arrival: '15:30', departure: '17:30' }, today);
    await saveTeacherAttendance(db, admin, { ...row, version: null, h: null, session1: null, session2: null, ev: null, note: null, arrival: '15:30', departure: '18:00' }, today);
    // The guru's own save keeps the admin's jam datang/pulang.
    const saved = await saveTeacherAttendance(db, teacher, { ...row, version: 1, arrival: '', departure: '' }, today);
    expect(saved).toMatchObject({ h: true, session1: true, ev: true, arrival: '15:30', departure: '18:00', note: 'Sesi 3 diganti', version: 2 });
    expect((await db.query('select actor_id from teacher_attendance_audit where teacher_id = $1 order by created_at desc limit 1', [teacher])).rows[0].actor_id).toBe(teacher);

    const own = await teacherAttendance(db, teacher, teacher, today, today);
    expect(own.editable).toBe(true);
    expect(own.scheduledSessions).toEqual([1]);
    expect((await teacherAttendance(db, teacher, teacher, '2025-07-15', today)).scheduledSessions).toEqual([]);
    expect((await teacherAttendance(db, teacher, teacher, '2025-07-09', today)).editable).toBe(false);
    expect((await teacherAttendance(db, admin, teacher, '2025-07-09', today)).editable).toBe(true);
    expect(own.month).toMatchObject({ month: '2025-07', totalJam: 4, hadir: 2, scheduledDays: 8, percent: 25 });
    expect(own.month.weeks[2].days[0]).toMatchObject({ date: '2025-07-14', scheduled: true, jam: 3 });
    expect(own.workSchedule).toMatchObject({ averageMinutes: null, weeklyMinutes: 0 });

    // Jam amal: admin sets the fixed schedule; guru only reads it.
    const entries = [{ weekday: 1, arrival: '15:30', departure: '20:00' }, { weekday: 3, arrival: '15:30', departure: '18:30' }];
    await expect(saveWorkSchedule(db, teacher, { teacherId: teacher, entries })).rejects.toMatchObject({ status: 403 });
    await expect(saveWorkSchedule(db, admin, { teacherId: teacher, entries: [{ weekday: 1, arrival: '15:30', departure: '15:30' }] })).rejects.toMatchObject({ status: 400 });
    await saveWorkSchedule(db, admin, { teacherId: teacher, entries });
    const amal = (await teacherAttendance(db, teacher, teacher, today, today)).workSchedule;
    expect(amal).toMatchObject({ averageMinutes: 225, weeklyMinutes: 450, monthlyMinutes: 1800 });
    expect(amal.days.map(d => [d.weekday, d.arrival, d.departure])).toEqual([[1, '15:30', '20:00'], [3, '15:30', '18:30']]);
    await saveWorkSchedule(db, admin, { teacherId: teacher, entries: [entries[0]] });
    expect((await teacherAttendance(db, admin, teacher, today, today)).workSchedule.weeklyMinutes).toBe(270);

    // Admin recap of every guru for the month; guru cannot read it.
    await expect(teacherMonthRecap(db, teacher, '2025-07')).rejects.toMatchObject({ status: 403 });
    const recap = await teacherMonthRecap(db, admin, '2025-07');
    expect(recap.month).toBe('2025-07');
    expect(recap.teachers.find(t => t.teacherId === teacher)).toMatchObject({ name: teacher, hadir: 2, totalJam: 4, scheduledDays: 8, percent: 25, weeklyMinutes: 270, monthlyMinutes: 1080 });
    expect(recap.teachers.find(t => t.teacherId === other)).toMatchObject({ hadir: 0, totalJam: 0, scheduledDays: 0, percent: null, weeklyMinutes: 0 });
  });
});
