import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent } from './master';
import { linkAccess } from './accounts';
import { createLesson, deleteLessonDraft, getLesson, saveLesson } from './lessons';
import { createPeriod } from './periods';
import { createReportCard, deleteReportDraft, getReportCard, submitReportCard, saveReportCard } from './report-cards';
import { deleteTeacherAttendance, saveTeacherAttendance, teacherAttendance } from './teacher-records';
import { reportComponents } from '../report-scoring';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('draft and teacher attendance deletion on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  async function setup() {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, other = `${id}-other`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [other, 'guru']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-A` });
    for (const user of [teacher, other]) await linkAccess(db, admin, { role: 'guru', userId: user, targetId: cls.id });
    const student = await createStudent(db, admin, { name: 'Santri Draf', classId: cls.id, startsOn: '2026-01-01', nis: '' });
    return { id, admin, teacher, other, cls, student };
  }
  const deletions = (recordId: string) => db.query('select category, action, target, before_data from record_deletion_audit where record_id=$1', [recordId]).then(r => r.rows);

  it('lets a teacher delete only their own lesson drafts and admins any draft, never a submitted lesson', async () => {
    const { admin, teacher, other, cls } = await setup();
    const own = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-02', number: 1 }, '9999-12-31');
    expect(own).toMatchObject({ createdBy: teacher });
    expect(await getLesson(db, teacher, own.id)).toMatchObject({ createdBy: teacher });
    const saved = await saveLesson(db, teacher, own.id, { version: 1, state: 'draft', entries: own.entries.map(e => ({ studentId: e.studentId, attendance: 'Izin' })) });
    await expect(deleteLessonDraft(db, other, own.id, saved.version)).rejects.toMatchObject({ status: 403 });
    await expect(deleteLessonDraft(db, teacher, own.id, 1)).rejects.toMatchObject({ status: 409 });
    expect(await deleteLessonDraft(db, teacher, own.id, saved.version)).toEqual({ id: own.id, deleted: true });
    for (const table of ['lesson_session where id', 'lesson_entry where session_id', 'lesson_audit where session_id'])
      expect((await db.query(`select 1 from ${table}=$1`, [own.id])).rowCount).toBe(0);
    const [record] = await deletions(own.id);
    expect(record).toMatchObject({ category: 'pembelajaran', action: 'lesson_draft_deleted', target: `${cls.name} - 2026-03-02 - Pertemuan 1` });
    expect(record.before_data.entries).toHaveLength(1);
    expect(record.before_data.audit.map((a: { action: string }) => a.action)).toEqual(['created', 'draft_saved']);
    await expect(deleteLessonDraft(db, teacher, own.id, saved.version)).rejects.toMatchObject({ status: 404 });

    const byOther = await createLesson(db, other, { classId: cls.id, date: '2026-03-03', number: 1 }, '9999-12-31');
    expect(await deleteLessonDraft(db, admin, byOther.id, 1)).toEqual({ id: byOther.id, deleted: true });

    const sent = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-04', number: 1 }, '9999-12-31');
    const submitted = await saveLesson(db, teacher, sent.id, { version: 1, state: 'submitted', entries: sent.entries.map(e => ({ studentId: e.studentId, attendance: 'Izin' })) });
    await expect(deleteLessonDraft(db, admin, sent.id, submitted.version)).rejects.toMatchObject({ status: 409 });
    await expect(deleteLessonDraft(db, teacher, sent.id, submitted.version)).rejects.toMatchObject({ status: 409 });
  }, 30000);

  it('deletes report card drafts with the same ownership rules and keeps submitted cards', async () => {
    const { admin, teacher, other, student } = await setup();
    const year = 3000 + Math.floor(Math.random() * 5000);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-07-01`, endsOn: `${year}-12-31` });
    const card = await createReportCard(db, teacher, { studentId: student.id, periodId: period.id });
    expect(await getReportCard(db, teacher, card.id)).toMatchObject({ createdBy: teacher });
    await expect(deleteReportDraft(db, other, card.id, card.version)).rejects.toMatchObject({ status: 403 });
    await expect(deleteReportDraft(db, teacher, card.id, card.version + 1)).rejects.toMatchObject({ status: 409 });
    expect(await deleteReportDraft(db, teacher, card.id, card.version)).toEqual({ id: card.id, deleted: true });
    expect((await db.query('select 1 from report_card where id=$1', [card.id])).rowCount).toBe(0);
    const [record] = await deletions(card.id);
    expect(record).toMatchObject({ category: 'rapor', action: 'report_draft_deleted' });
    expect(record.before_data.report).toMatchObject({ studentId: student.id, state: 'draft' });

    // The slot is free again; a submitted card cannot be deleted by anyone.
    const again = await createReportCard(db, teacher, { studentId: student.id, periodId: period.id });
    const scores = Object.fromEntries(reportComponents.map(c => [c.id, 80]));
    const saved = await saveReportCard(db, teacher, again.id, { version: again.version, scores });
    const submitted = await submitReportCard(db, teacher, again.id, saved.version);
    await expect(deleteReportDraft(db, admin, again.id, submitted.version)).rejects.toMatchObject({ status: 409 });
  }, 30000);

  it('lets only admins delete a teacher attendance record, with a version check and audit', async () => {
    const { admin, teacher } = await setup();
    const row = { teacherId: teacher, date: '2026-11-30', version: null, h: true, session1: true, session2: false, session3: false, ev: true, tb: false, arrival: '08:00', departure: '10:30' };
    const saved = await saveTeacherAttendance(db, admin, row);
    const input = { teacherId: teacher, date: '2026-11-30', version: saved.version };
    await expect(deleteTeacherAttendance(db, teacher, input)).rejects.toMatchObject({ status: 403 });
    await expect(deleteTeacherAttendance(db, admin, { ...input, version: 9 })).rejects.toMatchObject({ status: 409 });
    expect(await deleteTeacherAttendance(db, admin, input)).toEqual({ teacherId: teacher, date: '2026-11-30', deleted: true });
    expect((await teacherAttendance(db, admin, teacher, '2026-11-30')).current).toBeNull();
    const records = await db.query("select category, action, before_data from record_deletion_audit where record_id=$1", [`${teacher}:2026-11-30`]);
    expect(records.rows[0]).toMatchObject({ category: 'presensi guru', action: 'teacher_attendance_deleted', before_data: { arrival: '08:00', departure: '10:30', h: true } });
    await expect(deleteTeacherAttendance(db, admin, input)).rejects.toMatchObject({ status: 404 });
    // A new record can be written again for the same date.
    expect(await saveTeacherAttendance(db, admin, row)).toMatchObject({ version: 1 });
  }, 30000);
});
