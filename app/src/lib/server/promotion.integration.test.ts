import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent } from './master';
import { createLesson, saveLesson } from './lessons';
import { createPeriod } from './periods';
import { applyPromotion, promotionPlan } from './promotion';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('kenaikan kelas on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  it('plans each class with semester figures, then moves, graduates and exits santri all-or-nothing', async () => {
    const id = randomUUID(), admin = `${id}-admin`, guru = `${id}-guru`;
    for (const [user, role] of [[admin, 'admin'], [guru, 'guru']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    // Past years, so Lulus/Keluar (never after today) can be saved; a year no other test uses.
    const h = parseInt(id.slice(0, 4), 16), year = 1000 + h % 800, later = 7000 + h % 2000;
    const source = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-07-01`, endsOn: `${year}-12-20` });
    const target = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 2, startsOn: `${year + 1}-01-05`, endsOn: `${year + 1}-06-20` });
    const future = await createPeriod(db, admin, { schoolYear: `${later}/${later + 1}`, semester: 1, startsOn: `${later}-07-01`, endsOn: `${later}-12-20` });
    const c1 = await createClass(db, admin, { name: `${id} 1A` }), c2 = await createClass(db, admin, { name: `${id} 2A` }), c3 = await createClass(db, admin, { name: `${id} 3A` });
    await db.query('update school_class set active = false where id = $1', [c3.id]);
    const placed = async (name: string, classId: string) => createStudent(db, admin, { name: `${id} ${name}`, nis: '', classId, startsOn: `${year}-07-01` });
    const [ali, budi, citra, dina] = [await placed('Ali', c1.id), await placed('Budi', c1.id), await placed('Citra', c1.id), await placed('Dina', c1.id)];
    const eko = await placed('Eko', c2.id);
    const lesson = await createLesson(db, admin, { classId: c1.id, date: `${year}-07-02`, number: 1 }, '9999-12-31');
    await saveLesson(db, admin, lesson.id, { version: 1, state: 'submitted', entries: [
      { studentId: ali.id, attendance: 'Hadir', jilid: '1', page: 30, fluency: 'Lancar', adab: 'Baik' },
      { studentId: budi.id, attendance: 'Alpa' },
      { studentId: citra.id, attendance: 'Hadir', jilid: '1', page: 12, fluency: 'Belum lancar', adab: 'Baik' },
      { studentId: dina.id, attendance: 'Izin' }] });
    const card = (studentId: string, state: string, average: number | null, grade: string | null) => db.query(`insert into report_card
      (id, student_id, class_id, student_name, student_nis, class_name, school_year, semester, period_start, period_end, revision, state, components,
       average_tenths, grade, attendance, approved_by, approved_at, created_by, period_id)
      values ($1,$2,$3,'x','x',$4,$5,1,$6,$7,1,$8,'[]'::jsonb,$9,$10,$11,$12,$13,$14,$15)`,
      [randomUUID(), studentId, c1.id, c1.name, source.schoolYear, source.startsOn, source.endsOn, state, average, grade,
        state === 'approved' ? '{}' : null, state === 'approved' ? admin : null, state === 'approved' ? new Date() : null, admin, source.id]);
    await card(ali.id, 'approved', 885, 'A');
    await card(budi.id, 'draft', null, null);

    await expect(promotionPlan(db, guru, { periodId: target.id })).rejects.toMatchObject({ status: 403 });
    await expect(promotionPlan(db, admin, { periodId: randomUUID() })).rejects.toMatchObject({ status: 404 });
    await expect(promotionPlan(db, admin, { periodId: target.id, startsOn: `${year + 2}-01-01` })).rejects.toMatchObject({ status: 400 });

    // The plan defaults to the first day of the target semester and reads the semester before it.
    const plan = await promotionPlan(db, admin, { periodId: target.id });
    expect(plan).toMatchObject({ period: { id: target.id }, source: { id: source.id }, startsOn: target.startsOn });
    const mine = plan.classes.filter((c: { id: string }) => ([c1.id, c2.id, c3.id] as string[]).includes(c.id));
    expect(mine.map((c: { id: string; active: boolean }) => [c.id, c.active])).toEqual([[c1.id, true], [c2.id, true], [c3.id, false]]);
    expect(mine[0].students).toEqual([
      { id: ali.id, name: `${id} Ali`, nis: ali.nis, records: 1, hadir: 1, attendancePercent: 100, jilid: '1', page: 30, rapor: { state: 'approved', grade: 'A', averageTenths: 885 }, done: false },
      { id: budi.id, name: `${id} Budi`, nis: budi.nis, records: 1, hadir: 0, attendancePercent: 0, jilid: null, page: null, rapor: { state: 'draft', grade: null, averageTenths: null }, done: false },
      { id: citra.id, name: `${id} Citra`, nis: citra.nis, records: 1, hadir: 1, attendancePercent: 100, jilid: '1', page: 12, rapor: null, done: false },
      { id: dina.id, name: `${id} Dina`, nis: dina.nis, records: 1, hadir: 0, attendancePercent: 0, jilid: null, page: null, rapor: null, done: false }]);
    expect(mine[1].students.map((s: { id: string }) => s.id)).toEqual([eko.id]);
    expect(mine[2].students).toEqual([]);

    const move = (studentId: string, action: string, classId?: string) => ({ studentId, fromClassId: studentId === eko.id ? c2.id : c1.id, action, ...(classId ? { classId } : {}) });
    const apply = (periodId: string, moves: unknown[]) => applyPromotion(db, admin, { periodId, moves });
    await expect(applyPromotion(db, guru, { periodId: target.id, moves: [move(ali.id, 'naik', c2.id)] })).rejects.toMatchObject({ status: 403 });
    await expect(apply(target.id, [])).rejects.toMatchObject({ status: 400 });
    await expect(apply(target.id, [move(ali.id, 'naik', c3.id)])).rejects.toMatchObject({ status: 409 });
    await expect(apply(target.id, [move(ali.id, 'naik', c1.id)])).rejects.toMatchObject({ status: 400 });
    await expect(apply(target.id, [move(ali.id, 'pindah', c2.id)])).rejects.toMatchObject({ status: 400 });
    await expect(apply(target.id, [move(ali.id, 'naik', c2.id), move(ali.id, 'lulus')])).rejects.toMatchObject({ status: 400 });
    // Lulus on a future date is refused, and the move saved before it in the same request is rolled back.
    await expect(apply(future.id, [move(ali.id, 'naik', c2.id), move(citra.id, 'lulus')])).rejects.toMatchObject({ status: 400 });
    expect((await promotionPlan(db, admin, { periodId: future.id })).classes.find((c: { id: string }) => c.id === c1.id).students.map((s: { id: string }) => s.id))
      .toEqual([ali.id, budi.id, citra.id, dina.id]);

    // Budi stays (no move); Ali moves up; Citra and Eko graduate; Dina leaves.
    expect(await apply(target.id, [move(ali.id, 'naik', c2.id), move(citra.id, 'lulus'), move(dina.id, 'keluar'), move(eko.id, 'lulus')]))
      .toEqual({ naik: 1, lulus: 2, keluar: 1 });
    const day = `${year + 1}-01-04`;
    expect((await db.query(`select class_id, starts_on::text, ends_on::text from class_enrollment where student_id = $1 order by starts_on`, [ali.id])).rows)
      .toEqual([{ class_id: c1.id, starts_on: `${year}-07-01`, ends_on: day }, { class_id: c2.id, starts_on: target.startsOn, ends_on: null }]);
    expect((await db.query(`select active, inactive_reason, inactive_on::text from student where id = any($1) order by name`, [[citra.id, dina.id, budi.id]])).rows)
      .toEqual([{ active: true, inactive_reason: null, inactive_on: null }, { active: false, inactive_reason: 'lulus', inactive_on: day }, { active: false, inactive_reason: 'keluar', inactive_on: day }]);
    const reason = `Kenaikan kelas ${target.schoolYear} semester ${target.semester}`;
    expect((await db.query(`select action, after_data->>'reason' as reason from student_audit where student_id = any($1) order by action`, [[ali.id, citra.id]])).rows)
      .toEqual([{ action: 'class_transferred', reason }, { action: 'student_updated', reason }]);

    // Processed santri are shown as done and cannot be moved twice.
    const again = await promotionPlan(db, admin, { periodId: target.id });
    expect(again.classes.find((c: { id: string }) => c.id === c1.id).students.map((s: { name: string; done: boolean }) => [s.name, s.done]))
      .toEqual([[`${id} Ali`, true], [`${id} Budi`, false], [`${id} Citra`, true], [`${id} Dina`, true]]);
    await expect(apply(target.id, [move(ali.id, 'naik', c2.id)])).rejects.toMatchObject({ status: 409 });
  }, 30000);
});
