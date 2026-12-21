import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { legacyReportComponents, reportComponents } from '../report-scoring';
import { createClass, createStudent, listClasses, transferStudent, updateClass, updateStudent } from './master';
import { unlinkAccess } from './accounts';
import { createLesson, dashboardTasks, saveLesson } from './lessons';
import { classReportCards, classReportPrint, approveReportCard, createReportCard, getReportCard, listReportCards, returnReportCard, reviseReportCard, saveReportCard, submitReportCard, verifyReportCard } from './report-cards';
import { mudirOn } from './mudir';
import { createPeriod, updatePeriod } from './periods';

describe.skipIf(process.env.LESSON_TEST_DATABASE !== '1')('report cards on an isolated database', () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL });
  afterAll(() => db.end());
  it('distinguishes reports in a previous class without exposing them to an unassigned teacher',async()=>{
    const id=randomUUID(),admin=id+'-admin',teacher=id+'-teacher';
    for(const [user,role] of [[admin,'admin'],[teacher,'guru']]){
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)',[user,user+'@example.test']);
      await db.query('insert into user_role(user_id,role) values ($1,$2)',[user,role]);
    }
    const year=2100+parseInt(id.slice(0,4),16)%5000;
    const first=await createClass(db,admin,{name:id+' A'}),second=await createClass(db,admin,{name:id+' B'});
    const period=await createPeriod(db,admin,{schoolYear:`${year}/${year+1}`,semester:1,startsOn:`${year}-01-01`,endsOn:`${year}-12-31`});
    const student=await createStudent(db,admin,{name:id,nis:'',classId:first.id,startsOn:`${year}-01-01`});
    const report=await createReportCard(db,admin,{studentId:student.id,periodId:period.id});
    await transferStudent(db,admin,student.id,{classId:second.id,startsOn:`${year}-07-01`});
    await db.query('insert into teacher_class(user_id,class_id) values ($1,$2)',[teacher,second.id]);
    const restricted=await classReportCards(db,teacher,second.id,period.id);
    expect(restricted.summary).toMatchObject({total:1,missing:0,elsewhere:1,draft:0});
    expect(restricted.items[0]).toMatchObject({id:null,scores:null,otherReportExists:true,otherReportId:null});
    expect((await classReportCards(db,admin,second.id,period.id)).items[0].otherReportId).toBe(report.id);
    await expect(getReportCard(db,teacher,report.id)).rejects.toMatchObject({status:403});
    await expect(createReportCard(db,teacher,{studentId:student.id,periodId:period.id})).rejects.toMatchObject({status:409});
    await db.query('insert into teacher_class(user_id,class_id) values ($1,$2)',[teacher,first.id]);
    expect((await classReportCards(db,teacher,second.id,period.id)).items[0].otherReportId).toBe(report.id);
  },30000);
  it('gives the rapor editor the semester adab tally as a reference', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    const cls = await createClass(db, admin, { name: `${id} A` });
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-06-30` });
    const student = await createStudent(db, admin, { name: id, nis: '', classId: cls.id, startsOn: `${year}-01-01` });
    await db.query('insert into teacher_class(user_id,class_id) values ($1,$2)', [teacher, cls.id]);
    const present = { attendance: 'Hadir', jilid: '1', page: 1, fluency: 'Lancar' };
    for (const [date, entry] of [[`${year}-02-01`, { ...present, adab: 'Baik' }], [`${year}-02-02`, { ...present, adab: 'Tidak baik' }], [`${year}-02-03`, { ...present, adab: 'Baik' }], [`${year}-02-04`, { attendance: 'Sakit' }], [`${year}-07-01`, { ...present, adab: 'Tidak baik' }]] as const) {
      const lesson = await createLesson(db, teacher, { classId: cls.id, date, number: 1 }, '9999-12-31');
      await saveLesson(db, teacher, lesson.id, { version: 1, state: 'submitted', entries: [{ studentId: student.id, ...entry }] });
    }
    const report = await createReportCard(db, teacher, { studentId: student.id, periodId: period.id });
    // Only sent meetings inside the semester where the student was present and rated count.
    expect((await getReportCard(db, teacher, report.id)).adabTally).toEqual({ baik: 2, dinilai: 3 });
  });
  it('lists today\'s lesson state per accessible class and, for admin only, rapor awaiting approval', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000, today = `${year}-03-02`;
    // dashboardTasks returns the first 100 classes by name; the 0000 prefix keeps these classes in that window on a reused test database.
    const cls = `0000 ${id}`;
    const mine = await createClass(db, admin, { name: `${cls} Mine` }), other = await createClass(db, admin, { name: `${cls} Other` });
    const done = await createClass(db, admin, { name: `${cls} Done` });
    await db.query('insert into teacher_class(user_id,class_id) values ($1,$2),($1,$3)', [teacher, mine.id, done.id]);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-06-30` });
    const first = await createStudent(db, admin, { name: `${id} A`, nis: '', classId: mine.id, startsOn: `${year}-01-01` });
    const second = await createStudent(db, admin, { name: `${id} B`, nis: '', classId: mine.id, startsOn: `${year}-01-01` });
    const third = await createStudent(db, admin, { name: `${id} C`, nis: '', classId: done.id, startsOn: `${year}-01-01` });
    const draft = await createLesson(db, teacher, { classId: mine.id, date: today, number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, draft.id, { version: 1, state: 'draft', entries: [{ studentId: first.id, attendance: 'Izin' }, { studentId: second.id, attendance: null }] });
    const sent = await createLesson(db, teacher, { classId: done.id, date: today, number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, sent.id, { version: 1, state: 'submitted', entries: [{ studentId: third.id, attendance: 'Izin' }] });

    const teacherTasks = await dashboardTasks(db, teacher, today);
    expect(teacherTasks.pending).toEqual([]);
    expect(teacherTasks.today).toEqual([
      { id: done.id, name: `${cls} Done`, draftId: null, recorded: 0, total: 0, submitted: 1, schedule: [] },
      { id: mine.id, name: `${cls} Mine`, draftId: draft.id, recorded: 1, total: 2, submitted: 0, schedule: [] }
    ]);
    expect((await dashboardTasks(db, admin, today)).today.map(item => item.id)).toEqual(expect.arrayContaining([mine.id, other.id, done.id]));
    await expect(dashboardTasks(db, guardian, today)).rejects.toMatchObject({ status: 403 });
    await expect(dashboardTasks(db, teacher, '2026-02-30')).rejects.toMatchObject({ status: 400 });

    const card = await createReportCard(db, teacher, { studentId: first.id, periodId: period.id });
    const scores = Object.fromEntries(reportComponents.map(component => [component.id, '80']));
    const saved = await saveReportCard(db, teacher, card.id, { version: 1, scores, jilid: '3', memorization: 'Al-Ikhlas', advice: 'Semangat' });
    expect((await dashboardTasks(db, admin, today)).pending.filter(item => item.classId === mine.id)).toEqual([]);
    await submitReportCard(db, teacher, card.id, saved.version);
    expect((await dashboardTasks(db, admin, today)).pending.filter(item => item.classId === mine.id)).toEqual([
      { classId: mine.id, className: `${cls} Mine`, periodId: period.id, schoolYear: `${year}/${year + 1}`, semester: 1, count: 1 }
    ]);
    expect((await dashboardTasks(db, teacher, today)).pending).toEqual([]);
  }, 30000);
  it('uses official NIS in a new revision while preserving the approved snapshot', async () => {
    const id = randomUUID(), admin = `${id}-admin`, guardian = `${id}-guardian`;
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    for (const [user, role] of [[admin, 'admin'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const cls = await createClass(db, admin, { name: `${id}-class` });
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-12-31` });
    const students = await Promise.all(['Pertama', 'Kedua'].map(name => createStudent(db, admin, { name, nis: '', classId: cls.id, startsOn: '2020-01-01' })));
    await db.query('insert into guardian_student(user_id,student_id) values ($1,$2)', [guardian, students[0].id]);
    const cards = [];
    for (const student of students) {
      const card = await createReportCard(db, admin, { studentId: student.id, periodId: period.id });
      const saved = await saveReportCard(db, admin, card.id, { version: card.version, scores: Object.fromEntries(reportComponents.map(component => [component.id, '86'])) });
      const submitted = await submitReportCard(db, admin, card.id, saved.version);
      cards.push(await approveReportCard(db, admin, card.id, submitted.version));
    }
    const officialNis = `RESMI-${id}`;
    await updateStudent(db, admin, students[0].id, { name: 'Pertama', active: true, nis: officialNis });
    const revised = await reviseReportCard(db, admin, cards[0].id);
    expect(revised.studentNis).toBe(officialNis);
    expect((await getReportCard(db, guardian, cards[0].id)).studentNis).toBe(students[0].nis);
    expect((await reviseReportCard(db, admin, cards[1].id)).studentNis).toBe(students[1].nis);
    const submitted = await submitReportCard(db, admin, revised.id, revised.version);
    await approveReportCard(db, admin, revised.id, submitted.version);
    expect((await getReportCard(db, guardian, revised.id)).studentNis).toBe(officialNis);
    expect((await getReportCard(db, guardian, cards[0].id)).studentNis).toBe(students[0].nis);
  }, 30000);
  it('enforces approval, combines attendance across classes and preserves approved versions', async () => {
    const id = randomUUID(), admin = `${id}-admin`, teacher = `${id}-teacher`, guardian = `${id}-guardian`, stranger = `${id}-stranger`;
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    for (const [user, role] of [[admin, 'admin'], [teacher, 'guru'], [guardian, 'wali'], [stranger, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id, role) values ($1,$2)', [user, role]);
    }
    const oldClass = await createClass(db, admin, { name: `${id}-old` });
    const newClass = await createClass(db, admin, { name: `${id}-new` });
    const student = await createStudent(db, admin, { name: 'Santri Test', nis: id, classId: oldClass.id, startsOn: '2020-01-01' });
    await db.query('insert into teacher_class values ($1,$2)', [teacher, newClass.id]);
    await db.query('insert into guardian_student values ($1,$2)', [guardian, student.id]);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-12-31` });
    const oldLesson = await createLesson(db, admin, { classId: oldClass.id, date: `${year}-01-10`, number: 1 }, '9999-12-31');
    await saveLesson(db, admin, oldLesson.id, { version: 1, state: 'submitted', entries: [{ studentId: student.id, attendance: 'Hadir', jilid: '2', page: 18, fluency: 'Lancar', adab: 'Baik' }] });
    await transferStudent(db, admin, student.id, { classId: newClass.id, startsOn: `${year}-07-01` });
    const newLesson = await createLesson(db, teacher, { classId: newClass.id, date: `${year}-08-10`, number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, newLesson.id, { version: 1, state: 'submitted', entries: [{ studentId: student.id, attendance: 'Izin' }] });
    const card = await createReportCard(db, teacher, { studentId: student.id, periodId: period.id });
    await expect(updatePeriod(db, admin, period.id, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-11-30` })).rejects.toMatchObject({ status: 409 });
    expect(await listReportCards(db, guardian, student.id)).toEqual([]);
    await expect(getReportCard(db, guardian, card.id)).rejects.toMatchObject({ status: 403 });
    await expect(submitReportCard(db, teacher, card.id, 1)).rejects.toMatchObject({ status: 400 });
    const scores = Object.fromEntries(reportComponents.map(component => [component.id, '85.95']));
    const saved = await saveReportCard(db, teacher, card.id, { version: 1, scores, jilid: '3', memorization: 'Al-Ikhlas', advice: 'Semangat' });
    expect(saved.jilid).toBe('3');
    await expect(saveReportCard(db, teacher, card.id, { version: 1, scores })).rejects.toMatchObject({ status: 409 });
    const submitted = await submitReportCard(db, teacher, card.id, saved.version);
    expect(submitted).toMatchObject({ averageTenths: 860, grade: 'A', state: 'submitted' });
    await expect(approveReportCard(db, teacher, card.id, submitted.version)).rejects.toMatchObject({ status: 403 });
    const returned = await returnReportCard(db, admin, card.id, submitted.version, 'Periksa nilai');
    const resent = await submitReportCard(db, teacher, card.id, returned.version);
    // A one-day term for today, so the approval has a mudir to keep (shared by reruns on this database).
    await db.query(`insert into mudir (id, name, starts_on, ends_on) values ($1, 'Mudir Uji Hari Ini', current_date, current_date) on conflict (starts_on) do nothing`, [`${card.id}-mudir`]);
    const mudir = (await mudirOn(db))!.name;
    const approved = await approveReportCard(db, admin, card.id, resent.version);
    // The mudir in office on the approval day stays on the rapor, even if the record changes later.
    expect(approved.mudirName).toBe(mudir);
    expect(approved.jilid).toBe('3');
    await db.query('update "user" set name=$1 where id=$2', ['Nama admin berubah', admin]);
    expect((await getReportCard(db, guardian, card.id)).approvedByName).toBe(approved.approvedByName);
    const classPage = await classReportCards(db, teacher, newClass.id, period.id);
    expect(classPage.summary).toMatchObject({total:1,approved:1,A:1,missing:0});
    expect(classPage.items[0]).toMatchObject({id:card.id,studentId:student.id});
    expect((await classReportCards(db, teacher, newClass.id, period.id,25)).items).toEqual([]);
    await expect(classReportCards(db,guardian,newClass.id,period.id)).rejects.toMatchObject({status:403});
    await expect(classReportCards(db,teacher,oldClass.id,period.id)).rejects.toMatchObject({status:403});
    expect(approved.attendance).toEqual({ hadir: 1, izin: 1, sakit: 0, alpa: 0, total: 2, percent: 50, days: { izin: 1, sakit: 0, alpa: 0 } });
    await saveLesson(db, teacher, newLesson.id, { version: 2, state: 'submitted', reason: 'Koreksi presensi', entries: [{ studentId: student.id, attendance: 'Sakit' }] });
    expect((await getReportCard(db, guardian, card.id)).attendance).toEqual(approved.attendance);
    expect((await listReportCards(db, guardian, student.id))).toHaveLength(1);
    await expect(getReportCard(db, stranger, card.id)).rejects.toMatchObject({ status: 403 });
    await expect(saveReportCard(db, teacher, card.id, { version: approved.version, scores })).rejects.toMatchObject({ status: 409 });
    const later = await createLesson(db, teacher, { classId: newClass.id, date: `${year}-09-10`, number: 1 }, '9999-12-31');
    await saveLesson(db, teacher, later.id, { version: 1, state: 'submitted', entries: [{ studentId: student.id, attendance: 'Hadir', jilid: '2', page: 20, fluency: 'Lancar', adab: 'Baik' }] });
    expect((await getReportCard(db, guardian, card.id)).attendance.percent).toBe(50);
    const revision = await reviseReportCard(db, teacher, card.id);
    expect(revision.jilid).toBe('3');
    expect((await classReportCards(db,teacher,newClass.id,period.id)).summary).toMatchObject({total:1,draft:1,approved:0,A:0});
    const savedRevision = await saveReportCard(db, teacher, revision.id, { version: revision.version, scores, memorization: 'Al-Ikhlas', advice: 'Semangat' });
    expect(savedRevision.jilid).toBe('3');
    const changedRevision = await saveReportCard(db, teacher, revision.id, { version: savedRevision.version, scores, jilid: '4', memorization: 'Al-Ikhlas', advice: 'Semangat' });
    expect((await listReportCards(db, guardian, student.id))[0].id).toBe(card.id);
    const revisionSubmitted = await submitReportCard(db, teacher, revision.id, changedRevision.version);
    const revisionApproved = await approveReportCard(db, admin, revision.id, revisionSubmitted.version);
    expect(revisionApproved.attendance.percent).toBe(67);
    expect(revisionApproved.jilid).toBe('4');
    expect((await listReportCards(db, guardian, student.id))[0].id).toBe(revision.id);
    expect((await getReportCard(db, guardian, card.id)).attendance.percent).toBe(50);
    expect((await getReportCard(db, guardian, card.id)).jilid).toBe('3');
    // QR verifikasi: anyone with the token sees the approved rapor's identity and whether a revision replaced it.
    const oldToken = (await getReportCard(db, guardian, card.id)).verificationToken, newToken = revisionApproved.verificationToken;
    expect(oldToken).toMatch(/^[0-9a-f]{32}$/); expect(newToken).not.toBe(oldToken);
    expect(await verifyReportCard(db, newToken)).toMatchObject({ studentName: 'Santri Test', studentNis: id, className: `${id}-new`, schoolYear: `${year}/${year + 1}`, semester: 1,
      averageTenths: revisionApproved.averageTenths, grade: revisionApproved.grade, revision: revisionApproved.revision, current: true, latestRevision: revisionApproved.revision });
    expect(await verifyReportCard(db, oldToken)).toMatchObject({ revision: approved.revision, current: false, latestRevision: revisionApproved.revision });
    expect(JSON.stringify(await verifyReportCard(db, newToken))).not.toMatch(/scores|advice|studentId|"id"/);
    const draftRevision = await reviseReportCard(db, teacher, revision.id);
    expect(await verifyReportCard(db, draftRevision.verificationToken)).toBeNull();
    expect(await verifyReportCard(db, 'f'.repeat(32))).toBeNull();
    expect(await verifyReportCard(db, "x' or 1=1")).toBeNull();
  }, 30000);
  it('prints the TPQ format: Pokok+Penunjang average, wali kelas, absence days and class averages', async () => {
    const id = randomUUID(), admin = `${id}-admin`, homeroom = `${id}-homeroom`, other = `${id}-other`, outsider = `${id}-outsider`, guardian = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [homeroom, 'guru'], [other, 'guru'], [outsider, 'guru'], [guardian, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    const cls = await createClass(db, admin, { name: `${id} 1A` });
    for (const teacher of [homeroom, other]) await db.query('insert into teacher_class(user_id,class_id) values ($1,$2)', [teacher, cls.id]);
    // The wali kelas is one of the class's teachers, chosen by an admin.
    await expect(updateClass(db, homeroom, cls.id, { homeroomTeacherId: homeroom })).rejects.toMatchObject({ status: 403 });
    await expect(updateClass(db, admin, cls.id, { homeroomTeacherId: outsider })).rejects.toMatchObject({ status: 400 });
    expect(await updateClass(db, admin, cls.id, { homeroomTeacherId: homeroom })).toMatchObject({ homeroomTeacherId: homeroom });
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-06-30` });
    const yumna = await createStudent(db, admin, { name: `${id} Yumna`, nis: '', classId: cls.id, startsOn: `${year}-01-01` });
    const friend = await createStudent(db, admin, { name: `${id} Teman`, nis: '', classId: cls.id, startsOn: `${year}-01-01` });
    await db.query('insert into guardian_student(user_id,student_id) values ($1,$2)', [guardian, yumna.id]);
    // Two meetings on 2 Feb are one Izin day; Sakit twice, Alpa once.
    for (const [date, number, attendance] of [[`${year}-02-02`, 1, 'Izin'], [`${year}-02-02`, 2, 'Izin'], [`${year}-02-03`, 1, 'Sakit'], [`${year}-02-04`, 1, 'Sakit'], [`${year}-02-05`, 1, 'Alpa'], [`${year}-02-06`, 1, 'Hadir']] as const) {
      const lesson = await createLesson(db, homeroom, { classId: cls.id, date, number }, '9999-12-31');
      const entry = attendance === 'Hadir' ? { attendance, jilid: '1', page: 1, fluency: 'Lancar', adab: 'Baik' } : { attendance };
      await saveLesson(db, homeroom, lesson.id, { version: 1, state: 'submitted', entries: [{ studentId: yumna.id, ...entry }, { studentId: friend.id, attendance: 'Hadir', jilid: '1', page: 1, fluency: 'Lancar', adab: 'Baik' }] });
    }
    const example = { pokok_kelancaran: '92', pokok_fashohah: '87', pokok_tajwid: '88', pokok_suara: '87', penunjang_aqidah: '84', penunjang_sholat: '87', penunjang_sirah: '96', penunjang_doa: '89', penunjang_surat: '89', akhlak_bersih: '90', akhlak_disiplin: '88', akhlak_guru: '90', akhlak_teman: '90', akhlak_belajar: '90' };
    await db.query(`insert into mudir (id, name, starts_on, ends_on) values ($1, 'Mudir Uji Hari Ini', current_date, current_date) on conflict (starts_on) do nothing`, [`${id}-mudir`]);
    const approve = async (studentId: string, scores: Record<string, string>) => {
      const card = await createReportCard(db, other, { studentId, periodId: period.id });
      expect(card.components).toEqual(reportComponents);
      const saved = await saveReportCard(db, other, card.id, { version: card.version, scores, memorization: 'الزلزلة - التين', advice: 'Semangat' });
      const submitted = await submitReportCard(db, other, card.id, saved.version);
      return approveReportCard(db, admin, card.id, submitted.version);
    };
    // Materi Pokok and Akhlak are required; empty Penunjang is allowed.
    const incomplete = await createReportCard(db, other, { studentId: friend.id, periodId: period.id });
    const partial = await saveReportCard(db, other, incomplete.id, { version: incomplete.version, scores: { ...example, akhlak_guru: '' } });
    await expect(submitReportCard(db, other, incomplete.id, partial.version)).rejects.toMatchObject({ status: 400, message: expect.stringContaining('Materi Pokok dan Akhlak') });
    await db.query('delete from report_card_audit where report_id=$1', [incomplete.id]);
    await db.query('delete from report_card where id=$1', [incomplete.id]);
    const card = await approve(yumna.id, example);
    expect(card).toMatchObject({ averageTenths: 888, grade: 'A', homeroomName: homeroom });
    expect(card.attendance.days).toEqual({ izin: 1, sakit: 2, alpa: 1 });
    await approve(friend.id, Object.fromEntries(reportComponents.map(component => [component.id, '80'])));
    // A later change of wali kelas does not rewrite an approved rapor.
    await updateClass(db, admin, cls.id, { homeroomTeacherId: other });
    const read = await getReportCard(db, guardian, card.id);
    expect(read.homeroomName).toBe(homeroom);
    // Class averages come from the approved rapor of the class and semester, per component (in hundredths), for admin and
    // guru only: a wali never receives them, so a small class cannot reveal another child's scores.
    expect((await getReportCard(db, admin, card.id)).classAverages).toMatchObject({ pokok_kelancaran: 8600, penunjang_aqidah: 8200, penunjang_ayat: 8000, akhlak_disiplin: 8400 });
    expect((await getReportCard(db, homeroom, card.id)).classAverages).toMatchObject({ pokok_kelancaran: 8600 });
    expect(read).not.toHaveProperty('classAverages');
    expect(typeof read.signaturePlace).toBe('string');
    // Clearing the wali kelas is allowed; a removed teacher is never kept as wali kelas.
    await unlinkAccess(db, admin, { userId: other, targetId: cls.id, role: 'guru' });
    expect((await listClasses(db, admin)).find(item => item.id === cls.id)).toMatchObject({ homeroomTeacherId: null, teacherOptions: [{ id: homeroom, name: homeroom }] });
    await updateClass(db, admin, cls.id, { homeroomTeacherId: homeroom });
    expect(await updateClass(db, admin, cls.id, { homeroomTeacherId: null })).toMatchObject({ homeroomTeacherId: null });
  }, 30000);
  it('keeps the seventeen-component rule on a rapor created with Angka', async () => {
    const id = randomUUID(), admin = `${id}-admin`;
    await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [admin, `${admin}@example.test`]);
    await db.query('insert into user_role (user_id,role) values ($1,$2)', [admin, 'admin']);
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    const cls = await createClass(db, admin, { name: `${id} L` });
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 2, startsOn: `${year}-01-01`, endsOn: `${year}-06-30` });
    const student = await createStudent(db, admin, { name: id, nis: '', classId: cls.id, startsOn: `${year}-01-01` });
    const card = await createReportCard(db, admin, { studentId: student.id, periodId: period.id });
    await db.query('update report_card set components=$1 where id=$2', [JSON.stringify(legacyReportComponents), card.id]);
    const all = Object.fromEntries(legacyReportComponents.map(component => [component.id, '85.95']));
    const missing = await saveReportCard(db, admin, card.id, { version: card.version, scores: { ...all, penunjang_angka: '' } });
    await expect(submitReportCard(db, admin, card.id, missing.version)).rejects.toMatchObject({ status: 400, message: expect.stringContaining('17') });
    const saved = await saveReportCard(db, admin, card.id, { version: missing.version, scores: all });
    expect(await submitReportCard(db, admin, card.id, saved.version)).toMatchObject({ averageTenths: 860, grade: 'A' });
  }, 30000);
  it('prints every approved rapor of a class at once and lists the santri still without one', async () => {
    const id = randomUUID(), admin = `${id}-admin`, guru = `${id}-guru`, other = `${id}-other`, wali = `${id}-wali`;
    for (const [user, role] of [[admin, 'admin'], [guru, 'guru'], [other, 'guru'], [wali, 'wali']]) {
      await db.query('insert into "user" (id,name,email,"emailVerified") values ($1,$1,$2,false)', [user, `${user}@example.test`]);
      await db.query('insert into user_role (user_id,role) values ($1,$2)', [user, role]);
    }
    const year = 2100 + parseInt(id.slice(0, 4), 16) % 5000;
    const cls = await createClass(db, admin, { name: `${id}-cetak` });
    await db.query('insert into teacher_class(user_id,class_id) values ($1,$2)', [guru, cls.id]);
    const period = await createPeriod(db, admin, { schoolYear: `${year}/${year + 1}`, semester: 1, startsOn: `${year}-01-01`, endsOn: `${year}-12-31` });
    const [budi, ayu, citra, dodi] = await Promise.all(['Budi', 'Ayu', 'Citra', 'Dodi'].map(name => createStudent(db, admin, { name: `${name} ${id}`, nis: '', classId: cls.id, startsOn: '2020-01-01' })));
    const scores = Object.fromEntries(reportComponents.map(component => [component.id, '86']));
    const approve = async (studentId: string) => {
      const card = await createReportCard(db, admin, { studentId, periodId: period.id });
      const saved = await saveReportCard(db, admin, card.id, { version: card.version, scores });
      return approveReportCard(db, admin, card.id, (await submitReportCard(db, admin, card.id, saved.version)).version);
    };
    const ayuCard = await approve(ayu.id), budiCard = await approve(budi.id);
    await reviseReportCard(db, admin, budiCard.id); // a revision in progress: the approved rapor stays the official one
    const citraCard = await createReportCard(db, admin, { studentId: citra.id, periodId: period.id });
    await submitReportCard(db, admin, citraCard.id, (await saveReportCard(db, admin, citraCard.id, { version: citraCard.version, scores })).version);

    for (const user of [other, wali]) await expect(classReportPrint(db, user, cls.id, period.id)).rejects.toMatchObject({ status: 403 });
    await expect(classReportPrint(db, admin, cls.id, randomUUID())).rejects.toMatchObject({ status: 400 });
    const printed = await classReportPrint(db, guru, cls.id, period.id);
    expect(printed).toMatchObject({ classId: cls.id, periodId: period.id, className: cls.name, schoolYear: period.schoolYear, semester: 1 });
    // Same document as the single print, one per santri, by name.
    expect(printed.reports).toEqual([await getReportCard(db, admin, ayuCard.id), await getReportCard(db, admin, budiCard.id)]);
    expect(printed.pending).toEqual([
      { studentId: citra.id, studentName: `Citra ${id}`, state: 'submitted' },
      { studentId: dodi.id, studentName: `Dodi ${id}`, state: null }]);
  }, 30000);
});
