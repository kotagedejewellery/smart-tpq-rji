import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { createClass, createStudent, updateClass } from './master';
import { createCohort, listCohorts, updateCohort } from './cohorts';
import { createPeriod, deletePeriod, listPeriods } from './periods';
import { setTeacherClasses } from './teachers';
import { dashboardTasks } from './lessons';
import { copySchedule, createClassSlots, createSlot, deleteSlot, getSchedule, setUniform, updateSlot } from './schedule';

describe.skipIf(process.env.MASTER_TEST_DATABASE !== '1')('jadwal KBM on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());

  async function setup() {
    const id = randomUUID(), admin = `${id}-admin`, nada = `${id}-nada`, jeje = `${id}-jeje`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [nada, 'guru'], [jeje, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id, name, email, "emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    // Other suites pick years 2100–7099 on this reused database; these tests use 7200–9899 and skip years already taken.
    let year = 7200 + parseInt(id.slice(0, 4), 16) % 2700;
    while ((await db.query('select 1 from academic_period where school_year = $1', [`${year}/${year + 1}`])).rowCount) year = 7200 + (year - 7199) % 2700;
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-07-01`, endsOn: `${year}-12-31` });
    const next = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 2, startsOn: `${year + 1}-01-01`, endsOn: `${year + 1}-06-30` });
    const cohort = await createCohort(db, admin, { name: `${id} Angkatan 4`, color: 'biru' });
    const a = await createClass(db, admin, { name: `0000-${id}-4A`, cohortId: cohort.id }), b = await createClass(db, admin, { name: `0000-${id}-4B`, cohortId: cohort.id });
    await setTeacherClasses(db, admin, nada, { classIds: [b.id] });
    await setTeacherClasses(db, admin, jeje, { classIds: [a.id, b.id] });
    return { id, year, admin, nada, jeje, guardian, period, next, cohort, a, b };
  }
  const lesson = (periodId: string, classId: string, teacherId: string | null, extra: Record<string, unknown> = {}) =>
    ({ periodId, weekday: 1, startsAt: '15:30', endsAt: '16:40', session: 1, kind: 'kelas', classId, teacherId, place: 'Masjid Al-Makmur', ...extra });

  it('keeps an angkatan color', async () => {
    const { admin, cohort } = await setup();
    expect((await listCohorts(db, admin)).find(row => row.id === cohort.id)).toMatchObject({ color: 'biru' });
    await expect(updateCohort(db, admin, cohort.id, { name: 'x', color: 'emas' })).rejects.toMatchObject({ status: 400 });
    await updateCohort(db, admin, cohort.id, { name: cohort.name, color: 'ungu' });
    expect((await listCohorts(db, admin)).find(row => row.id === cohort.id)).toMatchObject({ color: 'ungu' });
  });

  it('lets admins schedule class lessons and activities that guru read with their own lessons marked', async () => {
    const { admin, nada, jeje, guardian, period, cohort, a, b } = await setup();
    await expect(createSlot(db, nada, lesson(period.id, b.id, nada))).rejects.toMatchObject({ status: 403 });
    // The teacher must be a guru who teaches that class.
    await expect(createSlot(db, admin, lesson(period.id, a.id, nada))).rejects.toMatchObject({ status: 400 });
    await expect(createSlot(db, admin, lesson(period.id, b.id, admin))).rejects.toMatchObject({ status: 400 });
    await expect(createSlot(db, admin, lesson(period.id, b.id, nada, { endsAt: '15:00' }))).rejects.toMatchObject({ status: 400 });
    await expect(createSlot(db, admin, lesson(period.id, b.id, nada, { weekday: 8 }))).rejects.toMatchObject({ status: 400 });

    const monday = await createSlot(db, admin, lesson(period.id, b.id, nada));
    await createSlot(db, admin, lesson(period.id, b.id, jeje, { weekday: 3, startsAt: '15:30', endsAt: '16:30' }));
    await createSlot(db, admin, lesson(period.id, a.id, null, { place: 'Joglo Tentrem' }));
    await createSlot(db, admin, { periodId: period.id, weekday: 1, startsAt: '16:40', endsAt: '17:00', session: null, kind: 'kegiatan', activity: 'Istirahat', place: null });
    // A class cannot sit in two lessons at once.
    await expect(createSlot(db, admin, lesson(period.id, b.id, jeje, { startsAt: '16:00', endsAt: '17:00' }))).rejects.toMatchObject({ status: 409 });

    const forNada = await getSchedule(db, nada, period.id);
    expect(forNada.editable).toBe(false);
    expect(forNada.period).toMatchObject({ id: period.id, semester: 1 });
    expect(forNada.slots.map(s => [s.weekday, s.startsAt, s.className ?? s.activity, s.mine])).toEqual([
      [1, '15:30', a.name, false], [1, '15:30', b.name, true], [1, '16:40', 'Istirahat', false], [3, '15:30', b.name, false]]);
    expect(forNada.slots[1]).toMatchObject({ teacherName: nada, cohortName: cohort.name, cohortColor: 'biru', session: 1, endsAt: '16:40', place: 'Masjid Al-Makmur' });
    // Without a named teacher, every teacher of the class sees it as theirs.
    expect((await getSchedule(db, jeje, period.id)).slots.map(s => s.mine)).toEqual([true, false, false, true]);
    expect((await getSchedule(db, admin, period.id)).editable).toBe(true);
    // A wali without a placed child sees nothing; an unknown account is refused.
    expect((await getSchedule(db, guardian, period.id)).slots).toEqual([]);
    await expect(getSchedule(db, 'no-such-user', period.id)).rejects.toMatchObject({ status: 403 });

    await updateSlot(db, admin, monday.id, lesson(period.id, b.id, jeje, { startsAt: '15:45' }));
    await expect(updateSlot(db, nada, monday.id, lesson(period.id, b.id, jeje))).rejects.toMatchObject({ status: 403 });
    await deleteSlot(db, admin, monday.id);
    await expect(deleteSlot(db, admin, monday.id)).rejects.toMatchObject({ status: 404 });
    const audit = await db.query('select action from schedule_audit where period_id = $1 order by created_at, action', [period.id]);
    expect(audit.rows.map(r => r.action).sort()).toEqual(['slot_created', 'slot_created', 'slot_created', 'slot_created', 'slot_deleted', 'slot_updated']);
  });

  it('keeps a uniform per day and copies a semester into an empty one', async () => {
    const { admin, nada, period, next, a, b } = await setup();
    await setUniform(db, admin, { periodId: period.id, weekday: 1, uniform: 'Batik Abu' });
    await setUniform(db, admin, { periodId: period.id, weekday: 2, uniform: 'Batik Hitam' });
    await setUniform(db, admin, { periodId: period.id, weekday: 2, uniform: '' });
    await expect(setUniform(db, nada, { periodId: period.id, weekday: 1, uniform: 'x' })).rejects.toMatchObject({ status: 403 });
    expect((await getSchedule(db, nada, period.id)).uniforms).toEqual([{ weekday: 1, uniform: 'Batik Abu' }]);

    await createSlot(db, admin, lesson(period.id, b.id, nada));
    await createSlot(db, admin, lesson(period.id, a.id, null, { weekday: 2 }));
    await expect(copySchedule(db, admin, { fromPeriodId: next.id, toPeriodId: period.id })).rejects.toMatchObject({ status: 409 });
    // Nada no longer teaches 4B and 4A is closed: the copy drops what no longer holds.
    await setTeacherClasses(db, admin, nada, { classIds: [] });
    await updateClass(db, admin, a.id, { active: false });
    expect(await copySchedule(db, admin, { fromPeriodId: period.id, toPeriodId: next.id })).toEqual({ copied: 1, skipped: 1, teachersCleared: 1 });
    const copied = await getSchedule(db, admin, next.id);
    expect(copied.slots).toMatchObject([{ classId: b.id, teacherId: null, startsAt: '15:30' }]);
    expect(copied.uniforms).toEqual([{ weekday: 1, uniform: 'Batik Abu' }]);
    await expect(copySchedule(db, admin, { fromPeriodId: period.id, toPeriodId: next.id })).rejects.toMatchObject({ status: 409 });
    // A period with a schedule keeps it; the schedule must be emptied before the period can go.
    await expect(deletePeriod(db, admin, next.id)).rejects.toMatchObject({ status: 409 });
    // Menu Semester says so up front: a semester holding a jadwal or only a uniform is marked, an empty one is not.
    const listed = await listPeriods(db, admin);
    expect(listed.find(p => p.id === next.id)).toMatchObject({ scheduled: true });
    expect(listed.find(p => p.id === period.id)).toMatchObject({ scheduled: true });
  });

  it('does not mark a semester without jadwal or uniform as scheduled', async () => {
    const { admin, next } = await setup();
    expect((await listPeriods(db, admin)).find(p => p.id === next.id)).toMatchObject({ scheduled: false });
  });

  it("shows a wali only their child's class lessons, and the activities on those days", async () => {
    const { id, admin, nada, jeje, guardian, period, a, b } = await setup();
    const today = new Date().toISOString().slice(0, 10);
    const child = await createStudent(db, admin, { name: `${id} Ahmad`, nis: '', classId: b.id, startsOn: today });
    await db.query('insert into guardian_student (user_id, student_id) values ($1, $2)', [guardian, child.id]);
    await createSlot(db, admin, lesson(period.id, b.id, nada));
    await createSlot(db, admin, lesson(period.id, a.id, jeje, { place: 'Joglo Tentrem' }));
    await createSlot(db, admin, lesson(period.id, b.id, jeje, { weekday: 3 }));
    await createSlot(db, admin, { periodId: period.id, weekday: 1, startsAt: '16:40', endsAt: '17:00', kind: 'kegiatan', activity: 'Istirahat' });
    await createSlot(db, admin, { periodId: period.id, weekday: 2, startsAt: '16:40', endsAt: '17:00', kind: 'kegiatan', activity: 'Evaluasi' });
    await setUniform(db, admin, { periodId: period.id, weekday: 1, uniform: 'Batik Abu' });

    const forWali = await getSchedule(db, guardian, period.id);
    expect(forWali.editable).toBe(false);
    expect(forWali.uniforms).toEqual([]);
    expect(forWali.slots.map(s => [s.weekday, s.className ?? s.activity, s.teacherName, s.studentNames, s.mine])).toEqual([
      [1, b.name, nada, [`${id} Ahmad`], false], [1, 'Istirahat', null, null, false], [3, b.name, jeje, [`${id} Ahmad`], false]]);
    // Admin and guru never get student names on the schedule.
    expect((await getSchedule(db, admin, period.id)).slots.every(s => s.studentNames === null)).toBe(true);
  });

  it('schedules several classes of an angkatan at once, each with its own teacher, all or nothing', async () => {
    const { admin, nada, jeje, period, a, b } = await setup();
    const many = (classes: unknown, extra: Record<string, unknown> = {}) => ({ ...lesson(period.id, '', null), classId: undefined, classes, ...extra });
    // Each teacher must teach their own class; nothing is saved when one entry is wrong.
    await expect(createClassSlots(db, admin, many([{ classId: a.id, teacherId: nada }, { classId: b.id, teacherId: nada }]))).rejects.toMatchObject({ status: 400 });
    await expect(createClassSlots(db, admin, many([{ classId: a.id }, { classId: a.id }]))).rejects.toMatchObject({ status: 400 });
    await expect(createClassSlots(db, admin, many([]))).rejects.toMatchObject({ status: 400 });
    await expect(createClassSlots(db, nada, many([{ classId: b.id, teacherId: nada }]))).rejects.toMatchObject({ status: 403 });
    expect((await getSchedule(db, admin, period.id)).slots).toEqual([]);

    const saved = await createClassSlots(db, admin, many([{ classId: a.id, teacherId: jeje }, { classId: b.id, teacherId: nada }]));
    expect(saved).toMatchObject({ created: 2, warnings: [] });
    expect((await getSchedule(db, admin, period.id)).slots.map(s => [s.className, s.teacherName, s.startsAt, s.place])).toEqual([
      [a.name, jeje, '15:30', 'Masjid Al-Makmur'], [b.name, nada, '15:30', 'Masjid Al-Makmur']]);
    // A clash in one class names it and saves none of the others.
    await db.query('delete from schedule_slot where period_id = $1 and class_id = $2', [period.id, b.id]);
    await expect(createClassSlots(db, admin, many([{ classId: b.id }, { classId: a.id }], { startsAt: '16:00', endsAt: '17:00' })))
      .rejects.toMatchObject({ status: 409, message: `${a.name}: kelas ini sudah terjadwal pada Senin 15:30–16:40.` });
    expect((await getSchedule(db, admin, period.id)).slots.map(s => s.className)).toEqual([a.name]);
    // A teacher placed in two classes at once is saved with a warning, as for a single lesson.
    const both = await createClassSlots(db, admin, many([{ classId: b.id, teacherId: jeje }], { startsAt: '16:00', endsAt: '17:00' }));
    expect(both.warnings).toEqual([`Pengajar juga terjadwal di ${a.name} pada Senin 15:30–16:40.`]);
    const audit = await db.query(`select count(*)::int as n from schedule_audit where period_id = $1 and action = 'slot_created'`, [period.id]);
    expect(audit.rows[0].n).toBe(3);
  });

  it('warns, without refusing, when a teacher is scheduled twice at once', async () => {
    const { admin, jeje, period, a, b } = await setup();
    const first = await createSlot(db, admin, lesson(period.id, a.id, jeje));
    expect(first.warnings).toEqual([]);
    const second = await createSlot(db, admin, lesson(period.id, b.id, jeje, { startsAt: '16:00', endsAt: '17:00' }));
    expect(second.warnings).toEqual([`Pengajar juga terjadwal di ${a.name} pada Senin 15:30–16:40.`]);
    // Back-to-back lessons do not clash.
    expect((await createSlot(db, admin, lesson(period.id, a.id, jeje, { startsAt: '16:40', endsAt: '17:30' }))).warnings).toEqual([`Pengajar juga terjadwal di ${b.name} pada Senin 16:00–17:00.`]);
    const shown = (await getSchedule(db, admin, period.id)).slots.map(s => [s.startsAt, s.teacherClash]);
    expect(shown).toEqual([['15:30', true], ['16:00', true], ['16:40', true]]);
    expect((await updateSlot(db, admin, second.id, lesson(period.id, b.id, jeje, { weekday: 2 }))).warnings).toEqual([]);
    expect((await getSchedule(db, admin, period.id)).slots.map(s => s.teacherClash)).toEqual([false, false, false]);
  });

  it("puts today's schedule on the dashboard: a guru's own lessons first, by time, with today's uniform", async () => {
    const { year, admin, nada, jeje, period, a, b } = await setup();
    // The first Monday of July, inside the semester (1 July to 31 December).
    const day = [1, 2, 3, 4, 5, 6, 7].find(d => new Date(Date.UTC(year, 6, d)).getUTCDay() === 1)!;
    const monday = `${year}-07-0${day}`;
    await createSlot(db, admin, lesson(period.id, b.id, nada, { startsAt: '16:00', endsAt: '17:00', place: 'Masjid Al-Makmur' }));
    await createSlot(db, admin, lesson(period.id, a.id, null, { startsAt: '15:00', endsAt: '15:45', session: 2, place: 'Joglo Tentrem' }));
    await createSlot(db, admin, lesson(period.id, b.id, jeje, { weekday: 3 }));
    await setUniform(db, admin, { periodId: period.id, weekday: 1, uniform: 'Batik Abu' });

    const forJeje = await dashboardTasks(db, jeje, monday);
    expect(forJeje.uniform).toBe('Batik Abu');
    expect(forJeje.scheduled).toBe(true);
    // 4A has no named teacher, so it is Jeje's; 4B on Monday belongs to Nada.
    expect(forJeje.today.map(c => [c.name, c.schedule])).toEqual([
      [a.name, [{ startsAt: '15:00', endsAt: '15:45', session: 2, place: 'Joglo Tentrem', teacherName: null, teacherGender: null }]],
      [b.name, []]]);
    const forNada = await dashboardTasks(db, nada, monday);
    expect(forNada.today.map(c => [c.name, c.schedule.map((s: { startsAt: string }) => s.startsAt)])).toEqual([[b.name, ['16:00']]]);
    const forAdmin = (await dashboardTasks(db, admin, monday)).today.filter(c => c.id === a.id || c.id === b.id);
    expect(forAdmin.map(c => [c.name, c.schedule.map((s: { teacherName: string | null }) => s.teacherName)])).toEqual([[a.name, [null]], [b.name, [nada]]]);
    // Outside any semester there is no schedule and no uniform.
    const outside = await dashboardTasks(db, jeje, `${year}-06-01`);
    expect([outside.uniform, outside.scheduled, outside.today.every(c => !c.schedule.length)]).toEqual([null, false, true]);
  });

  it('keeps an ended semester as a read-only archive and picks the current one by default', async () => {
    const { id, admin, b } = await setup();
    const old = 1100 + parseInt(id.slice(0, 4), 16) % 800;
    const ended = await createPeriod(db, admin, { schoolYear: `${old}/${old + 1}`, semester: 1, startsOn: `${old}-07-01`, endsOn: `${old}-12-31` });
    await expect(createSlot(db, admin, lesson(ended.id, b.id, null))).rejects.toMatchObject({ status: 409 });
    await expect(setUniform(db, admin, { periodId: ended.id, weekday: 1, uniform: 'Batik Abu' })).rejects.toMatchObject({ status: 409 });
    expect((await getSchedule(db, admin, ended.id)).editable).toBe(false);
    await expect(getSchedule(db, admin, 'missing')).rejects.toMatchObject({ status: 404 });
    const chosen = (await getSchedule(db, admin)).period;
    if (chosen) expect(chosen.endsOn >= new Date().toISOString().slice(0, 10) || chosen.id !== ended.id).toBe(true);
  });
});
