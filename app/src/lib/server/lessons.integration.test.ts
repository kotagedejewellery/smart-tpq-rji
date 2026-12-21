import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent, transferStudent, updateStudent } from './master';
import { lessonCorrectionDetail, listAudit } from './audit';
import { classReport, classReportExport, classStandings, createLesson, dashboardSummary, getLesson, listLessons, listProgress, saveLesson, studentProgressExport } from './lessons';

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('lessons on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('refuses a lesson dated after today in the TPQ time zone', async () => {
    const id = randomUUID(), admin = `${id}-admin`;
    await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [admin, `${admin}@example.test`]);
    await db.query('insert into user_role (user_id,role) values ($1,$2)', [admin, 'admin']);
    const cls = await createClass(db, admin, { name: `${id}-class` });
    await createStudent(db, admin, { nis: id, name: 'Synthetic', classId: cls.id, startsOn: '2020-01-01' });
    await expect(createLesson(db, admin, { classId: cls.id, date: '2026-03-11', number: 1 }, '2026-03-10')).rejects.toMatchObject({ status: 400, message: 'Tanggal pertemuan tidak boleh melewati hari ini.' });
    expect(await createLesson(db, admin, { classId: cls.id, date: '2026-03-10', number: 1 }, '2026-03-10')).toMatchObject({ date: '2026-03-10' });
  });
  it('corrects submitted lessons only for authorized users with reason, version and audit', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, other = `${id}-other`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [other, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const child = await createStudent(db, admin, { nis: id, name: 'Synthetic', classId: cls.id, startsOn: '2020-01-01' });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, cls.id]);
    await db.query('insert into guardian_student values ($1,$2)', [guardian, child.id]);
    const lesson = await createLesson(db, teacher, { classId: cls.id, date: '2026-01-10', number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries: [{ studentId: child.id, attendance: 'Izin' }] });
    const correction = { version: 2, state: 'submitted', reason: 'Perbaiki presensi', entries: [{ studentId: child.id, attendance: 'Hadir', jilid: '1', page: 4, fluency: 'Lancar' }] };
    await expect(saveLesson(db, other, lesson.id, correction)).rejects.toMatchObject({ status: 403 });
    await expect(saveLesson(db, guardian, lesson.id, correction)).rejects.toMatchObject({ status: 403 });
    await expect(saveLesson(db, teacher, lesson.id, { ...correction, reason: '  ' })).rejects.toMatchObject({ status: 400 });
    await expect(saveLesson(db, teacher, lesson.id, { ...correction, version: 1 })).rejects.toMatchObject({ status: 409 });
    await expect(saveLesson(db, teacher, lesson.id, { ...correction, entries: [{ studentId: child.id, attendance: 'Hadir' }] })).rejects.toMatchObject({ status: 400 });
    expect((await getLesson(db, teacher, lesson.id)).entries[0].attendance).toBe('Izin');
    const saved = await saveLesson(db, teacher, lesson.id, correction);
    expect(saved).toMatchObject({ state: 'submitted', version: 3 });
    expect((await listProgress(db, guardian, child.id))[0].attendance).toBe('Hadir');
    expect((await studentProgressExport(db, teacher, child.id, '', 'Semua')).rows).toEqual([expect.objectContaining({ attendance: 'Hadir' })]);
    const audit = await db.query("select id, actor_id, correction_reason, before_data, after_data from lesson_audit where session_id=$1 and action='corrected'", [lesson.id]);
    expect(audit.rows[0]).toMatchObject({ actor_id: teacher, correction_reason: 'Perbaiki presensi', before_data: [{ attendance: 'Izin' }], after_data: [{ attendance: 'Hadir' }] });
    const auditEvents = [];
    for (let offset = 0; offset < 1000; offset += 25) { const page = await listAudit(db, admin, offset); auditEvents.push(...page.items); if (!page.hasMore) break; }
    expect(auditEvents).toContainEqual(expect.objectContaining({ actor_id: teacher, action: 'corrected', correctionReason: 'Perbaiki presensi' }));
    const detail = await lessonCorrectionDetail(db, admin, audit.rows[0].id);
    expect(detail).toMatchObject({ reason: 'Perbaiki presensi', changes: [{ name: 'Synthetic', nis: id, fields: [
      { field: 'Kehadiran', before: 'Izin', after: 'Hadir' },
      { field: 'Jilid', before: null, after: '1' }, { field: 'Halaman', before: null, after: 4 },
      { field: 'Kelancaran', before: null, after: 'Lancar' }
    ] }] });
    await expect(lessonCorrectionDetail(db, teacher, audit.rows[0].id)).rejects.toMatchObject({ status: 403 });
    await expect(lessonCorrectionDetail(db, guardian, audit.rows[0].id)).rejects.toMatchObject({ status: 403 });
    await expect(lessonCorrectionDetail(db, admin, 'missing')).rejects.toMatchObject({ status: 404 });
    await expect(saveLesson(db, teacher, lesson.id, correction)).rejects.toMatchObject({ status: 409 });
    const adminSaved = await saveLesson(db, admin, lesson.id, { ...correction, version: 3, reason: 'Koreksi admin', entries: [{ studentId: child.id, attendance: 'Sakit' }] });
    expect(adminSaved.version).toBe(4);
  });
  it('records adab for present students, reports it and keeps older lessons correctable without it', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const a = await createStudent(db, admin, { nis: `${id}-a`, name: 'Adab A', classId: cls.id, startsOn: '2020-01-01' });
    const b = await createStudent(db, admin, { nis: `${id}-b`, name: 'Adab B', classId: cls.id, startsOn: '2020-01-01' });
    const c = await createStudent(db, admin, { nis: `${id}-c`, name: 'Adab C', classId: cls.id, startsOn: '2020-01-01' });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, cls.id]);
    await db.query('insert into guardian_student values ($1,$2)', [guardian, a.id]);
    const lesson = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-02', number: 1 }, '9999-12-31');
    const present = { attendance: 'Hadir', jilid: '2', page: 5, fluency: 'Lancar' };
    const entries = [{ studentId: a.id, ...present, adab: 'Baik' }, { studentId: b.id, ...present, adab: 'Tidak baik' }, { studentId: c.id, attendance: 'Izin' }];
    // Adab is required for a present student on submit, and only Baik or Tidak baik are accepted.
    await expect(saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries: entries.map(e => e.studentId === a.id ? { ...e, adab: null } : e) })).rejects.toMatchObject({ status: 400 });
    await expect(saveLesson(db, teacher, lesson.id, { version: 1, state: 'draft', entries: entries.map(e => e.studentId === a.id ? { ...e, adab: 'Sedang' } : e) })).rejects.toMatchObject({ status: 400 });
    await saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries });
    expect((await getLesson(db, teacher, lesson.id)).entries.map((e: { adab: string | null }) => e.adab)).toEqual(['Baik', 'Tidak baik', null]);
    // Class report: Adab baik = Baik ÷ present students with an adab, like kelancaran.
    const report = await classReport(db, teacher, cls.id, '2026-03-02', 'Harian', 0);
    expect(report.summary).toMatchObject({ adabBaik: 1, adabDinilai: 2, adabPercent: 50 });
    expect(report.items.map((row: { adab: string | null }) => row.adab)).toEqual(['Baik', 'Tidak baik', null]);
    expect((await classReportExport(db, teacher, cls.id, '2026-03-02', 'Harian')).rows[0]).toMatchObject({ adab: 'Baik' });
    // The guardian sees the child's adab per meeting.
    // The guardian's daily card names who recorded the meeting.
    await db.query(`insert into teacher_profile (user_id, gender, updated_by) values ($1, 'P', $1)`, [teacher]);
    expect((await listProgress(db, guardian, a.id))[0]).toMatchObject({ adab: 'Baik', teacherName: teacher, teacherGender: 'P' });
    expect((await studentProgressExport(db, guardian, a.id, '', 'Semua')).rows[0]).toMatchObject({ adab: 'Baik' });
    // Correcting a lesson recorded with adab still requires it.
    await expect(saveLesson(db, teacher, lesson.id, { version: 2, state: 'submitted', reason: 'Hapus adab', entries: entries.map(e => ({ ...e, adab: null })) })).rejects.toMatchObject({ status: 400 });
    // A lesson sent before adab existed (no adab at all) can be corrected without inventing one.
    const old = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-03', number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, old.id, { version: 1, state: 'submitted', entries });
    await db.query('update lesson_entry set adab = null where session_id = $1', [old.id]);
    // The editor is told which rule applies: required for lessons with adab, optional for older ones.
    expect((await getLesson(db, teacher, lesson.id)).adabRequired).toBe(true);
    expect((await getLesson(db, teacher, old.id)).adabRequired).toBe(false);
    expect((await createLesson(db, teacher, { classId: cls.id, date: '2026-03-04', number: 1 }, '9999-12-31')).adabRequired).toBe(true);
    const corrected = await saveLesson(db, teacher, old.id, { version: 2, state: 'submitted', reason: 'Perbaiki halaman', entries: entries.map(e => ({ ...e, adab: null, page: e.attendance === 'Hadir' ? 6 : undefined })) });
    expect(corrected.version).toBe(3);
    // The correction audit lists adab as its own field.
    const fix = await saveLesson(db, teacher, lesson.id, { version: 2, state: 'submitted', reason: 'Adab B membaik', entries: entries.map(e => e.studentId === b.id ? { ...e, adab: 'Baik' } : e) });
    expect(fix.version).toBe(3);
    const audit = await db.query("select id from lesson_audit where session_id=$1 and action='corrected'", [lesson.id]);
    expect((await lessonCorrectionDetail(db, admin, audit.rows[0].id)).changes).toEqual([expect.objectContaining({ name: 'Adab B', fields: [{ field: 'Adab', before: 'Tidak baik', after: 'Baik' }] })]);
  });
  it('paginates only the teacher’s assigned classes', async () => {
    const id = randomUUID(), teacher = `${id}-teacher`;
    await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [teacher, `${teacher}@example.test`]);
    await db.query('insert into user_role (user_id, role) values ($1,$2)', [teacher, 'guru']);
    await db.query(`insert into school_class (id, name) select $1 || n, $1 || lpad(n::text, 2, '0') from generate_series(1,51) n`, [id]);
    await db.query(`insert into teacher_class (user_id, class_id) select $1, $2 || n from generate_series(1,51) n`, [teacher, id]);
    const first = await dashboardSummary(db, teacher, '2025-07-01');
    const second = await dashboardSummary(db, teacher, '2025-07-01', '', 50);
    expect(first.classes).toHaveLength(50);
    expect(first.hasMore).toBe(true);
    expect(second.classes).toHaveLength(1);
    expect(second.hasMore).toBe(false);
    expect(first.classes.map((row: { id: string }) => row.id)).not.toContain(second.classes[0].id);
  });
  it('scopes dashboard aggregates to assigned classes and linked children', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const child = await createStudent(db, admin, { name: 'Child', nis: `${id}-1`, classId: cls.id, startsOn: '2020-01-01' });
    const sibling = await createStudent(db, admin, { name: 'Other child', nis: `${id}-2`, classId: cls.id, startsOn: '2020-01-01' });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, cls.id]);
    await db.query('insert into guardian_student values ($1,$2)', [guardian, child.id]);
    const lesson = await createLesson(db, teacher, { classId: cls.id, date: '2025-07-10', number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries: [
      { studentId: child.id, attendance: 'Hadir', jilid: '1', page: 2, fluency: 'Lancar', adab: 'Baik' },
      { studentId: sibling.id, attendance: 'Alpa' }
    ] });
    expect(await dashboardSummary(db, admin, '2025-07-01', cls.id)).toMatchObject({ sessions: 1, records: 2, hadir: 1, alpa: 1, attendancePercent: 50 });
    expect(await dashboardSummary(db, teacher, '2025-07-01', cls.id)).toMatchObject({ records: 2, attendancePercent: 50 });
    expect(await dashboardSummary(db, guardian, '2025-07-01', cls.id)).toMatchObject({ records: 1, hadir: 1, alpa: 0, attendancePercent: 100 });
    expect((await dashboardSummary(db, teacher, '2025-07-01', cls.id)).trend.slice(0, 2)).toEqual([
      { week: 1, records: 0, attendancePercent: null, fluencyPercent: null },
      { week: 2, records: 2, attendancePercent: 50, fluencyPercent: 100 }
    ]);
    expect((await dashboardSummary(db, guardian, '2025-07-01', cls.id)).trend[1]).toMatchObject({ records: 1, attendancePercent: 100, fluencyPercent: 100 });
    expect((await dashboardSummary(db, teacher, '2025-07-01')).classes).toEqual([expect.objectContaining({ id: cls.id, records: 2, attendancePercent: 50, fluencyPercent: 100 })]);
    expect((await dashboardSummary(db, guardian, '2025-07-01')).classes).toEqual([]);
    expect((await dashboardSummary(db, teacher, '2025-08-01')).classes).toEqual([expect.objectContaining({ id: cls.id, records: 0, attendancePercent: null, fluencyPercent: null })]);
    await db.query("update lesson_entry set attendance='Hadir', fluency=null where session_id=$1 and student_id=$2", [lesson.id, sibling.id]);
    expect(await dashboardSummary(db, admin, '2025-07-01', cls.id)).toMatchObject({ hadir: 2, fluencyPercent: 100 });
    expect((await dashboardSummary(db, teacher, '2025-07-01')).classes[0].fluencyPercent).toBe(100);
    expect((await classReport(db, admin, cls.id, '2025-07-01', 'Bulanan', 0)).summary.fluencyPercent).toBe(100);
    await db.query('update lesson_entry set fluency=null where session_id=$1', [lesson.id]);
    expect((await dashboardSummary(db, admin, '2025-07-01', cls.id)).fluencyPercent).toBeNull();
    expect((await dashboardSummary(db, teacher, '2025-07-01', cls.id)).trend[1].fluencyPercent).toBeNull();
    expect((await classReport(db, admin, cls.id, '2025-07-01', 'Bulanan', 0)).summary.fluencyPercent).toBeNull();
    const otherClass = await createClass(db, admin, { name: `${id}-unassigned` });
    expect((await dashboardSummary(db, teacher, '2025-07-01', otherClass.id)).classes).toEqual([]);
    expect((await dashboardSummary(db, teacher, '2025-07-01', otherClass.id)).trend.every((item: { records: number; attendancePercent: number | null }) => item.records === 0 && item.attendancePercent === null)).toBe(true);
    await expect(dashboardSummary(db, teacher, '2025-07-01', '', -1)).rejects.toMatchObject({ status: 400 });
    await db.query('update user_role set enabled = false where user_id = $1', [guardian]);
    await expect(dashboardSummary(db, guardian, '2025-07-01')).rejects.toMatchObject({ status: 403 });
  }, 30000);
  it('enforces access, preserves roster and safely saves and submits lessons', async () => {
    const prefix = randomUUID(), admin = `${prefix}-admin`, teacher = `${prefix}-teacher`, other = `${prefix}-other`, guardian = `${prefix}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [other, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${prefix}-class` });
    const next = await createClass(db, admin, { name: `${prefix}-next` });
    const child = await createStudent(db, admin, { name: 'Synthetic student', nis: prefix, classId: cls.id, startsOn: '2020-01-01' });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, cls.id]);
    await expect(createLesson(db, other, { classId: cls.id, date: '2024-01-01', number: 1 }, '9999-12-31')).rejects.toMatchObject({ status: 403 });
    await expect(listLessons(db, guardian, cls.id)).rejects.toMatchObject({ status: 403 });
    const lesson = await createLesson(db, teacher, { classId: cls.id, date: '2024-01-01', number: 1 }, '9999-12-31');
    expect(lesson.entries).toHaveLength(1);
    await db.query('insert into guardian_student values ($1,$2)', [guardian, child.id]);
    expect(await listProgress(db, guardian, child.id)).toEqual([]);
    await expect(createLesson(db, teacher, { classId: cls.id, date: '2024-01-01', number: 1 }, '9999-12-31')).rejects.toMatchObject({ status: 409 });
    await expect(getLesson(db, other, lesson.id)).rejects.toMatchObject({ status: 403 });
    await expect(saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries: [{ studentId: child.id, attendance: 'Hadir' }] })).rejects.toMatchObject({ status: 400 });
    expect((await getLesson(db, teacher, lesson.id)).version).toBe(1);
    const draft = await saveLesson(db, teacher, lesson.id, { version: 1, state: 'draft', entries: [{ studentId: child.id, attendance: 'Hadir', jilid: '2' }] });
    expect(draft.version).toBe(2);
    expect((await classReport(db, teacher, cls.id, '2024-01-01', 'Bulanan', 0)).summary.records).toBe(0);
    expect((await dashboardSummary(db, guardian, '2024-01-01')).attendancePercent).toBeNull();
    await expect(classReport(db, guardian, cls.id, '2024-01-01', 'Bulanan', 0)).rejects.toMatchObject({ status: 403 });
    await expect(saveLesson(db, teacher, lesson.id, { version: 1, state: 'draft', entries: [{ studentId: child.id }] })).rejects.toMatchObject({ status: 409 });
    await expect(saveLesson(db, teacher, lesson.id, { version: 2, state: 'draft', entries: [{ studentId: 'unknown' }] })).rejects.toMatchObject({ status: 400 });
    await updateStudent(db, admin, child.id, { name: 'Changed name', active: true });
    await transferStudent(db, admin, child.id, { classId: next.id, startsOn: '2024-02-01' });
    const submitted = await saveLesson(db, teacher, lesson.id, { version: 2, state: 'submitted', entries: [{ studentId: child.id, attendance: 'Hadir', jilid: '2', page: 18, fluency: 'Lancar', adab: 'Baik' }] });
    expect(submitted.entries[0].name).toBe('Synthetic student');
    expect(submitted.state).toBe('submitted');
    const report = await classReport(db, teacher, cls.id, '2024-01-01', 'Bulanan', 0);
    expect(report.summary).toMatchObject({ sessions: 1, records: 1, hadir: 1, attendancePercent: 100 });
    expect(report.summary.fluencyPercent).toBe(100);
    expect(await dashboardSummary(db, teacher, '2024-01-01')).toMatchObject({ sessions: 1, records: 1, hadir: 1, attendancePercent: 100, fluencyPercent: 100 });
    expect(await dashboardSummary(db, guardian, '2024-01-01')).toMatchObject({ records: 1, hadir: 1 });
    expect(await dashboardSummary(db, other, '2024-01-01')).toMatchObject({ records: 0, attendancePercent: null });
    expect(await dashboardSummary(db, teacher, '2024-02-01')).toMatchObject({ records: 0, attendancePercent: null });
    expect(await dashboardSummary(db, teacher, '2024-01-01', next.id)).toMatchObject({ records: 0 });
    await expect(dashboardSummary(db, 'missing', '2024-01-01')).rejects.toMatchObject({ status: 403 });
    expect(report.items[0].name).toBe('Synthetic student');
    const printRows = (await classReportExport(db, teacher, cls.id, '2024-01-01', 'Bulanan')).rows;
    expect(printRows).toEqual([expect.objectContaining({ studentId: child.id, date: '2024-01-01', attendance: 'Hadir', fluency: 'Lancar', adab: 'Baik' })]);
    expect((await classReportExport(db, admin, cls.id, '2024-02-01', 'Bulanan')).rows).toHaveLength(0);
    await expect(classReportExport(db, other, cls.id, '2024-01-01', 'Bulanan')).rejects.toMatchObject({ status: 403 });
    await expect(classReportExport(db, guardian, cls.id, '2024-01-01', 'Bulanan')).rejects.toMatchObject({ status: 403 });
    expect((await classReport(db, teacher, cls.id, '2024-02-01', 'Bulanan', 0)).summary.attendancePercent).toBeNull();
    expect((await listProgress(db, guardian, child.id))).toHaveLength(1);
    expect(await studentProgressExport(db, guardian, child.id, '2024-01-01', 'Bulanan')).toMatchObject({ name: 'Changed name', nis: prefix, rows: [expect.objectContaining({ attendance: 'Hadir' })] });
    expect((await studentProgressExport(db, guardian, child.id, '2024-02-01', 'Bulanan')).rows).toHaveLength(0);
    expect((await studentProgressExport(db, admin, child.id, '', 'Semua')).rows).toHaveLength(1);
    await expect(studentProgressExport(db, other, child.id, '', 'Semua')).rejects.toMatchObject({ status: 403 });
    await expect(studentProgressExport(db, teacher, child.id, '', 'Semua')).rejects.toMatchObject({ status: 403 });
    await expect(studentProgressExport(db, guardian, 'other-student', '', 'Semua')).rejects.toMatchObject({ status: 403 });
    expect(await listProgress(db, other, child.id)).toEqual([]);
    expect(await listProgress(db, guardian, 'other-student')).toEqual([]);
    await expect(saveLesson(db, teacher, lesson.id, { version: 3, state: 'draft', entries: [{ studentId: child.id }] })).rejects.toMatchObject({ status: 409 });
    expect((await db.query('select action from lesson_audit where session_id = $1 order by created_at', [lesson.id])).rows.map(row => row.action)).toEqual(['created', 'draft_saved', 'submitted']);
    await db.query('delete from teacher_class where user_id = $1 and class_id = $2', [teacher, cls.id]);
    expect((await dashboardSummary(db, teacher, '2024-01-01')).records).toBe(0);
    await expect(getLesson(db, teacher, lesson.id)).rejects.toMatchObject({ status: 403 });
    expect(await listProgress(db, teacher, child.id)).toEqual([]);
  }, 30000);
  it('prevents concurrent overwrites and paginates report details without changing totals', async () => {
    const id = randomUUID(), admin = `${id}-admin`, classId = `${id}-class`;
    await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [admin, `${admin}@example.test`]);
    await db.query('insert into user_role (user_id, role) values ($1,$2)', [admin, 'admin']);
    await db.query('insert into school_class (id, name) values ($1,$1)', [classId]);
    await db.query(`insert into student (id, nis, name) select $1 || n, $1 || n, 'Santri ' || n from generate_series(1, 51) n`, [id]);
    await db.query(`insert into class_enrollment (student_id, class_id, starts_on) select $1 || n, $2, '2020-01-01'::date from generate_series(1, 51) n`, [id, classId]);
    const lesson = await createLesson(db, admin, { classId, date: '2026-11-24', number: 1 }, '9999-12-31');
    const entries = lesson.entries.map(row => ({ studentId: row.studentId, attendance: 'Alpa' }));
    const attempts = await Promise.allSettled([
      saveLesson(db, admin, lesson.id, { version: 1, state: 'draft', entries }),
      saveLesson(db, admin, lesson.id, { version: 1, state: 'draft', entries })
    ]);
    expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(attempts.filter(result => result.status === 'rejected')).toHaveLength(1);
    await saveLesson(db, admin, lesson.id, { version: 2, state: 'submitted', entries });
    const first = await classReport(db, admin, classId, '2026-11-24', 'Harian', 0);
    const second = await classReport(db, admin, classId, '2026-11-24', 'Harian', 50);
    expect(first.summary).toMatchObject({ sessions: 1, records: 51, alpa: 51, attendancePercent: 0 });
    expect(first.items).toHaveLength(50);
    expect(second.items).toHaveLength(1);
    expect(second.summary).toEqual(first.summary);
  }, 30000);
  it('shows each student the last submitted Hadir reading of the same class, outside stored and audited entries', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` }), other = await createClass(db, admin, { name: `${id}-other` });
    const child = await createStudent(db, admin, { nis: id, name: 'Prev', classId: cls.id, startsOn: '2020-01-01' });
    await db.query('insert into teacher_class values ($1,$2),($1,$3)', [teacher, cls.id, other.id]);
    const submit = async (date: string, number: number, entry: Record<string, unknown>) => {
      const lesson = await createLesson(db, teacher, { classId: cls.id, date, number }, '9999-12-31');
      await saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries: [{ studentId: child.id, ...entry }] });
    };
    const first = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-01', number: 1 }, '9999-12-31');
    expect(first.entries[0].previous).toBeNull();
    await saveLesson(db, teacher, first.id, { version: 1, state: 'submitted', entries: [{ studentId: child.id, attendance: 'Hadir', jilid: '2', page: 20, fluency: 'Lancar', adab: 'Baik' }] });
    await submit('2026-03-02', 1, { attendance: 'Izin' });
    const draft = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-03', number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, draft.id, { version: 1, state: 'draft', entries: [{ studentId: child.id, attendance: 'Hadir', jilid: '9', page: 99, fluency: 'Lancar', adab: 'Baik' }] });
    const next = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-04', number: 1 }, '9999-12-31');
    expect(next.entries[0]).toMatchObject({ jilid: null, previous: { date: '2026-03-01', jilid: '2', page: 20, fluency: 'Lancar' } });
    expect((await getLesson(db, teacher, next.id)).entries[0].previous).toMatchObject({ jilid: '2' });
    const earlier = await createLesson(db, teacher, { classId: cls.id, date: '2026-02-28', number: 1 }, '9999-12-31');
    expect(earlier.entries[0].previous).toBeNull();
    const saved = await saveLesson(db, teacher, next.id, { version: 1, state: 'draft', entries: [{ studentId: child.id, attendance: 'Hadir', jilid: '2' }] });
    expect(saved.entries[0].previous).toMatchObject({ jilid: '2', page: 20 });
    const audit = await db.query('select after_data from lesson_audit where session_id = $1', [next.id]);
    expect(JSON.stringify(audit.rows)).not.toContain('previous');
    await transferStudent(db, admin, child.id, { classId: other.id, startsOn: '2026-03-05' });
    const moved = await createLesson(db, teacher, { classId: other.id, date: '2026-03-06', number: 1 }, '9999-12-31');
    expect(moved.entries[0].previous).toBeNull();
  }, 30000);
  it('ranks the best and lowest santri of each class a guru teaches from the month\'s submitted lessons', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-A` }), untaught = await createClass(db, admin, { name: `${id}-B` });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, cls.id]);
    const names = ['Ahmad', 'Bilal', 'Citra', 'Dewi'];
    const students = [];
    for (const name of names) students.push(await createStudent(db, admin, { nis: `${id}-${name}`, name, classId: cls.id, startsOn: '2020-01-01' }));
    const late = await createStudent(db, admin, { nis: `${id}-Eka`, name: 'Eka', classId: cls.id, startsOn: '2026-03-04' });
    await createStudent(db, admin, { nis: `${id}-Fajar`, name: 'Fajar', classId: untaught.id, startsOn: '2020-01-01' });
    const nameOf = new Map<string, string>([...students, late].map(student => [student.id, student.name]));
    const hadir = (fluency: string, adab: string) => ({ attendance: 'Hadir', jilid: '1', page: 1, fluency, adab });
    const plan: Record<string, (day: number) => object> = {
      Ahmad: () => hadir('Lancar', 'Baik'),
      Bilal: day => day === 2 ? { attendance: 'Alpa' } : hadir('Lancar', 'Baik'),
      Citra: () => hadir('Belum lancar', 'Baik'),
      Dewi: () => hadir('Belum lancar', 'Tidak baik'),
      Eka: () => hadir('Lancar', 'Baik')
    };
    for (const day of [2, 3, 4, 5]) {
      const lesson = await createLesson(db, teacher, { classId: cls.id, date: `2026-03-0${day}`, number: 1 }, '9999-12-31');
      const entries = lesson.entries.map((entry: { studentId: string }) => ({ studentId: entry.studentId, ...plan[nameOf.get(entry.studentId)!](day) }));
      await saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries });
    }
    // A draft does not count.
    const draft = await createLesson(db, teacher, { classId: cls.id, date: '2026-03-06', number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, draft.id, { version: 1, state: 'draft', entries: draft.entries.map((entry: { studentId: string }) => ({ studentId: entry.studentId, attendance: 'Alpa' })) });

    const standings = await classStandings(db, teacher, '2026-03-20');
    expect(standings.map(c => c.className)).toEqual([`${id}-A`]);
    const [row] = standings;
    expect(row.top.map(s => [s.name, s.attendancePercent, s.fluencyPercent, s.adabPercent, s.score])).toEqual([
      ['Ahmad', 100, 100, 100, 100], ['Bilal', 75, 100, 100, 92], ['Citra', 100, 0, 100, 67]]);
    expect(row.bottom.map(s => [s.name, s.score])).toEqual([['Dewi', 33]]);
    expect(row).toMatchObject({ ranked: 4, unranked: 1, minMeetings: 4, month: '2026-03' });
    expect(late.id).toBeTruthy();
    expect((await classStandings(db, teacher, '2026-04-02'))[0]).toMatchObject({ ranked: 0, top: [], bottom: [] });
    await expect(classStandings(db, admin, '2026-03-20')).rejects.toMatchObject({ status: 403 });
  });
});
