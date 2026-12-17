import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { Pool } from 'pg';
import { reportComponents } from '../report-scoring';
import { createClass, createStudent, transferStudent, updateStudent } from './master';
import { createLesson, dashboardTasks, saveLesson } from './lessons';
import { classReportCards, approveReportCard, createReportCard, getReportCard, listReportCards, returnReportCard, reviseReportCard, saveReportCard, submitReportCard } from './report-cards';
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
      const lesson = await createLesson(db, teacher, { classId: cls.id, date, number: 1 });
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
    const draft = await createLesson(db, teacher, { classId: mine.id, date: today, number: 1 });
    await saveLesson(db, teacher, draft.id, { version: 1, state: 'draft', entries: [{ studentId: first.id, attendance: 'Izin' }, { studentId: second.id, attendance: null }] });
    const sent = await createLesson(db, teacher, { classId: done.id, date: today, number: 1 });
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
    const oldLesson = await createLesson(db, admin, { classId: oldClass.id, date: `${year}-01-10`, number: 1 });
    await saveLesson(db, admin, oldLesson.id, { version: 1, state: 'submitted', entries: [{ studentId: student.id, attendance: 'Hadir', jilid: '2', page: 18, fluency: 'Lancar', adab: 'Baik' }] });
    await transferStudent(db, admin, student.id, { classId: newClass.id, startsOn: `${year}-07-01` });
    const newLesson = await createLesson(db, teacher, { classId: newClass.id, date: `${year}-08-10`, number: 1 });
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
    expect(approved.attendance).toEqual({ hadir: 1, izin: 1, sakit: 0, alpa: 0, total: 2, percent: 50 });
    await saveLesson(db, teacher, newLesson.id, { version: 2, state: 'submitted', reason: 'Koreksi presensi', entries: [{ studentId: student.id, attendance: 'Sakit' }] });
    expect((await getReportCard(db, guardian, card.id)).attendance).toEqual(approved.attendance);
    expect((await listReportCards(db, guardian, student.id))).toHaveLength(1);
    await expect(getReportCard(db, stranger, card.id)).rejects.toMatchObject({ status: 403 });
    await expect(saveReportCard(db, teacher, card.id, { version: approved.version, scores })).rejects.toMatchObject({ status: 409 });
    const later = await createLesson(db, teacher, { classId: newClass.id, date: `${year}-09-10`, number: 1 });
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
  }, 30000);
});
