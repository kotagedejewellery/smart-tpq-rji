import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { saveTeacherAttendance, teacherAttendance } from './teacher-records';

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
});
