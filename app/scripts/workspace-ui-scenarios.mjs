// Synthetic UI fixtures: every request is intercepted, including writes and file imports.
import assert from 'node:assert/strict';
import { reportComponents } from '../src/lib/report-scoring.ts';

export const workspaceFixture = { fail: false, path: '', gate: null, calls: 0, requests: [], teacherEmpty: false };
export function setCardState(state) { card = { ...card, state, attendance: { hadir: 1, izin: 0, sakit: 0, alpa: 0, percent: 100, days: { izin: 0, sakit: 2, alpa: 1 } }, approvedAt: '2026-12-01T00:00:00Z', approvedByName: 'Admin Uji' }; }
export function reportFixture() { return approvedSnapshot ?? card; }
export function resetRoleCard(state) { approvedSnapshot=null; card={...card,id:'card-1',revision:1}; setCardState(state); }
let approvedSnapshot = null;
let card = {
  id: 'card-1', studentId: 's1', studentName: 'Santri Uji', studentNis: 'TEST-1', className: 'Kelas Uji',
  schoolYear: '2026/2027', semester: 1, revision: 1, state: 'draft', version: 1,
  periodStart: '2026-07-01', periodEnd: '2026-12-31', components: reportComponents, adabTally: { baik: 18, dinilai: 20 },
  scores: Object.fromEntries(reportComponents.map(c => [c.id, 8000])), jilid: '3', memorization: 'Surat pendek',
  advice: 'Terus berlatih membaca.', returnReason: null, averageTenths: 800, grade: 'B', attendance: null,
  mudirName: 'Mudir Uji', homeroomName: 'Wali Kelas Uji', signaturePlace: 'Bantul', classAverages: Object.fromEntries(reportComponents.map(c => [c.id, 8250]))
};
const queuedCard = () => ({...card,id:'next-card',studentId:'s2',studentName:'Santri Kedua',state:'submitted'});
let teacher = { date: '2026-12-01', version: 1, h: true, session1: true, session2: false, session3: null, ev: false, tb: false, arrival: '15:00', departure: '16:30', note: 'Catatan uji' };
// Hari libur of period-1: one kept national day with a sent lesson, and SKB suggestions not kept yet.
let holidays = [{ id:'h1', startsOn:'2026-08-17', endsOn:'2026-08-17', name:'Proklamasi Kemerdekaan', kind:'nasional', lessons:1 }];
const holidaySuggestions = [{ startsOn:'2026-08-25', endsOn:'2026-08-25', name:'Maulid Nabi Muhammad saw.', kind:'nasional' },
  { startsOn:'2026-12-24', endsOn:'2026-12-24', name:'Kelahiran Yesus Kristus', kind:'cuti' }, { startsOn:'2026-12-25', endsOn:'2026-12-25', name:'Kelahiran Yesus Kristus', kind:'nasional' }];
// skbMissing stands for a semester whose year has no SKB list in the app: nothing to suggest, and the year is named.
let skbMissing = false;
const holidayCalendar = () => ({ period:{id:'period-1',schoolYear:'2026/2027',semester:1,startsOn:'2026-07-01',endsOn:'2026-12-31'},
  holidays:[...holidays].sort((a,b)=>a.startsOn.localeCompare(b.startsOn)), missingYears:skbMissing ? [2028] : [],
  suggestions:skbMissing ? [] : holidaySuggestions.filter(s=>!holidays.some(h=>h.startsOn===s.startsOn && h.kind===s.kind)) });
// Rekap TPQ: two classes; a semester recap adds the rapor per class.
const recapClass = (id, name, extra) => ({ id, name, cohortName:'Angkatan 4', homeroomName:'Guru Uji', teachers:['Guru Uji'], students:9, scheduledDays:20, sentDays:18, missingDays:2,
  records:160, hadir:136, izin:10, sakit:6, alpa:8, attendancePercent:85, absentPercent:15, fluencyPercent:72, adabPercent:94, ...extra });
const recapFixture = (kind, date, periodId) => {
  const start = kind==='Semester' ? '2026-07-01' : kind==='Bulanan' ? `${date.slice(0,7)}-01` : date, end = kind==='Semester' ? '2026-12-31' : kind==='Bulanan' ? `${date.slice(0,7)}-28` : date;
  const rapor = kind==='Semester' ? { rapor:{ approved:6, submitted:1, inProgress:1, missing:1, averageTenths:853, grades:{A:4,B:2,C:0,D:0} } } : {};
  return { kind, start, end, today:'2026-12-21', period: kind==='Semester' ? {id:periodId,schoolYear:'2026/2027',semester:1,startsOn:'2026-07-01',endsOn:'2026-12-31'} : null,
    summary:{ classes:2, students:18, scheduledDays:40, sentDays:35, missingDays:5, records:300, hadir:250, izin:20, sakit:12, alpa:18, attendancePercent:83, absentPercent:17, fluencyPercent:70, adabPercent:93 },
    classes:[recapClass('class-1','Kelas Uji',rapor), recapClass('class-2','Kelas Dua Belas Panjang Sekali',{ ...rapor, missingDays:3, sentDays:17, attendancePercent:null, absentPercent:null, fluencyPercent:null, adabPercent:null })],
    teachers:[{id:'g1',name:'Guru Uji',gender:'P',scheduledDays:24,hadir:22,jam:40,percent:92}],
    attention:[{studentId:'s1',name:'Santri Uji',classId:'class-1',className:'Kelas Uji',records:8,hadir:4,alpa:3,attendancePercent:50}],
    holidays:[{startsOn:'2026-12-24',endsOn:'2026-12-25',name:'Kelahiran Yesus Kristus',kind:'nasional'}], thresholds:{percent:70,alpa:3,minRecords:3} };
};
// Kenaikan kelas: one class with three santri (one already processed), an active target in another angkatan and an inactive class.
const promotionStudent = (id, name, extra) => ({ id, name, nis:`NIS-${id}`, records:24, hadir:22, attendancePercent:92, jilid:'3', page:40, rapor:null, done:false, ...extra });
const promotionFixture = startsOn => ({ period:{id:'period-1',schoolYear:'2026/2027',semester:1,startsOn:'2026-07-01',endsOn:'2026-12-31'},
  source:{id:'period-0',schoolYear:'2025/2026',semester:2,startsOn:'2026-01-05',endsOn:'2026-06-20'}, startsOn,
  classes:[{ id:'class-1', name:'Kelas Uji', active:true, jilid:'3', cohortId:'cohort-4', cohortName:'Angkatan 4', students:[
      promotionStudent('s1','Santri Uji',{ rapor:{state:'approved',grade:'A',averageTenths:885} }),
      promotionStudent('s2','Santri Kedua Dengan Nama Panjang Sekali',{ records:10, hadir:5, attendancePercent:50, jilid:null, page:null, rapor:{state:'draft',grade:null,averageTenths:null} }),
      promotionStudent('s3','Santri Selesai',{ done:true })] },
    { id:'class-2', name:'Kelas Empat', active:true, jilid:'4', cohortId:'cohort-5', cohortName:'Angkatan 5', students:[] },
    { id:'class-3', name:'Kelas Lama', active:false, jilid:null, cohortId:null, cohortName:null, students:[] }] });
// Pendaftaran: one open applicant who may already be enrolled and whose guardian already has a wali account.
const blankProfile = { nickname:null, gender:'L', birthPlace:'Purworejo', birthDate:'2019-03-04', childOrder:null, siblingCount:null, aspiration:null, address:null, acceptedOn:null, initialJilid:'1', schoolName:null, schoolLevel:null, schoolGrade:null, fatherName:'Pak Ahmad', fatherJob:null, motherName:null, motherJob:null, parentPhone:'081234567890' };
let registrations = [{ id:'reg-1', state:'baru', studentName:'Hasan Calon', guardianName:'Wali Uji', guardianPhone:'081234567890', guardianEmail:'wali.uji@example.test', note:null, profile:blankProfile, version:1,
  classId:null, className:null, startsOn:null, studentId:null, guardianUserId:null, guardianUserName:null, decisionReason:null, decidedAt:null, createdAt:'2026-12-20T03:00:00Z',
  duplicates:[{ studentId:'s1', name:'Hasan Calon', className:'Kelas Uji' }], guardianAccount:{ id:'w1', name:'Wali Uji' } }];
export function advanceTeacherVersion() { teacher = {...teacher, version:teacher.version+10, note:'Perubahan admin lain'}; }
export async function workspaceResponse(request) {
  const path = new URL(request.url).pathname;
  workspaceFixture.requests.push({path,method:request.method,input:request.postData ? JSON.parse(request.postData) : null, query:new URL(request.url).search});
  if (path==='/api/report-cards/card-2' && request.method==='PUT') { const input=JSON.parse(request.postData); card={...card,...input,scores:Object.fromEntries(Object.entries(input.scores).map(([id,value])=>[id,Math.round(Number(value)*100)]))}; return {status:200,body:card}; }

  if (path === workspaceFixture.path) {
    workspaceFixture.calls++;
    await workspaceFixture.gate;
    if (workspaceFixture.fail && (!workspaceFixture.failMethod || request.method === workspaceFixture.failMethod)) return { status: workspaceFixture.status || 503, body: { message: 'Permintaan uji gagal. Silakan coba lagi.' } };
  }
  if (path === '/api/report-cards/class') {
    const summary={total:1,missing:0,draft:0,returned:0,submitted:0,approved:0,A:0,B:0,C:0,D:0};
    summary[card.state]=1;if(card.state==='approved')summary[card.grade]=1;
    let items=[card];
    if(workspaceFixture.matrixExtra){items.push({...card,id:'other-card',studentId:'s2',studentName:'Santri Kedua',state:'draft',scores:Object.fromEntries(reportComponents.map(c=>[c.id,8000]))});summary.total++;summary.draft++;}
    // Approval queue: a draft listed before the submitted rapor, and a second submitted rapor to open next.
    if(workspaceFixture.matrixQueue){items.unshift({...card,id:'queue-card',studentId:'s0',studentName:'Santri Antre',state:'draft'});items.push(queuedCard());summary.total+=2;summary.draft++;summary.submitted++;}
    if(workspaceFixture.matrixElsewhere){items=[{...card,id:null,scores:null,state:null,otherReportExists:true,otherReportId:card.id}];Object.assign(summary,{total:1,missing:0,draft:0,approved:0,submitted:0,elsewhere:1});}
    return {status:200,body:{classId:'class-1',periodId:'period-1',className:'Kelas Uji',schoolYear:'2026/2027',semester:1,offset:0,limit:25,summary,items}};
  }
  if (path === '/api/report-cards/next-card') return {status:200,body:queuedCard()};
  if (!['/api/report-cards','/api/report-cards/card-1','/api/report-cards/card-1/action','/api/teacher-attendance','/api/teacher-attendance/recap','/api/teacher-attendance/schedule','/api/history/students','/api/history/teachers','/api/students/import','/api/accounts/g1/reset-password','/api/periods','/api/holidays','/api/recap','/api/promotions','/api/registrations'].includes(path) && !/^\/api\/registrations\/[^/]+(\/decision)?$/.test(path) && !/^\/api\/holidays\/[^/]+$/.test(path)) return null;
  const input = request.postData ? JSON.parse(request.postData) : {};
  let body;
  if (path === '/api/report-cards') body = request.method === 'POST' ? card : workspaceFixture.noCards ? [] : workspaceFixture.newerCardList ? [{...card,state:'approved',version:card.version+1,averageTenths:950,grade:'A'}] : [card,...(approvedSnapshot?[approvedSnapshot]:[])];
  else if (path === '/api/report-cards/card-1/action') { if(input.action==='revise') { approvedSnapshot=structuredClone(card); card={...card,id:'card-2',revision:card.revision+1,state:'draft',attendance:null}; return {status:200,body:card}; } card = {...card, state: {submit:'submitted',return:'returned',approve:'approved',revise:'draft'}[input.action], version:card.version+1, returnReason:input.reason}; setCardState(card.state); body=card; }
  else if (path === '/api/report-cards/card-1') {
    if (request.method === 'PUT') card = { ...card, ...input, version: card.version + 1, scores: Object.fromEntries(Object.entries(input.scores).map(([id,value])=>[id,Math.round(Number(value)*100)])) };
    body = approvedSnapshot ?? card;
    // Like the server: a wali never receives the class averages.
    if (workspaceFixture.wali) { const { classAverages, ...rest } = body; body = rest; }
  } else if (path === '/api/teacher-attendance') {
    if (request.method === 'PUT' && workspaceFixture.enforceTeacherVersion && input.version !== teacher.version) return {status:409,body:{message:'Data telah berubah.'}};
    if (request.method === 'PUT') { teacher = { ...teacher, ...input, version: teacher.version + 1 }; body = teacher; }
    else body = { teacherId: new URL(request.url).searchParams.get('teacherId'), date: new URL(request.url).searchParams.get('date') ?? teacher.date, current: workspaceFixture.teacherEmpty ? null : teacher, monthCount: 1, summary: { h: 1, session1: 1, session2: 0, session3: 0, ev: 0, tb: 0, activities: 1 }, weeklyMinutes: workspaceFixture.teacherEmpty ? null : 90, estimatedFourWeeksMinutes: workspaceFixture.teacherEmpty ? null : 360, schedules: [{ id:'schedule-1', sourceLabel:'Jadwal sintetis', createdAt:'2026-12-01T00:00:00Z', entries:[{weekday:'Senin',arrival:'15:00',departure:'16:30'}] }],
      editable: !!workspaceFixture.teacherEditable, scheduledSessions: [1],
      month: { month:'2026-12', totalJam: workspaceFixture.teacherEmpty ? 0 : 1, hadir: workspaceFixture.teacherEmpty ? 0 : 1, scheduledDays: 4, percent: workspaceFixture.teacherEmpty ? 0 : 25,
        weeks: [{ number:1, jam: workspaceFixture.teacherEmpty ? 0 : 1, days: [{ date:'2026-12-01', weekday:2, scheduled:true, jam: workspaceFixture.teacherEmpty ? 0 : 1, record: workspaceFixture.teacherEmpty ? null : teacher }, { date:'2026-12-02', weekday:3, scheduled:false, jam:0, record:null }] }] },
      workSchedule: workspaceFixture.teacherEmpty ? { days: [], averageMinutes: null, weeklyMinutes: 0, monthlyMinutes: 0 }
        : { days: [{ weekday:1, arrival:'15:30', departure:'20:00', minutes:270 }, { weekday:6, arrival:'15:30', departure:'17:30', minutes:120 }], averageMinutes: 195, weeklyMinutes: 390, monthlyMinutes: 1560 } };
  } else if (path === '/api/teacher-attendance/schedule') body = { teacherId: input.teacherId, days: input.entries.map(e => ({ ...e, minutes: 60 })), averageMinutes: 60, weeklyMinutes: 60 * input.entries.length, monthlyMinutes: 240 * input.entries.length };
  else if (path === '/api/teacher-attendance/recap') body = { month: new URL(request.url).searchParams.get('month'), open:false, teachers: [{ teacherId:'g1', name:'Guru Uji', hadir:12, totalJam:35, scheduledDays:25, percent:48, averageMinutes:235, weeklyMinutes:1410, monthlyMinutes:5640 }] };
  else if (path === '/api/history/students') body = input.confirmed ? { imported:1,sessions:1 } : { className:'Kelas Uji',sheet:'Angk. 1',entries:[{date:'2026-12-01',name:'Santri Uji',nis:'TEST-1',attendance:'Hadir'}],issues:[] };
  else if (path === '/api/history/teachers') body = input.confirmed ? { imported:1 } : { kind:input.kind,sourceName:'Guru Sumber',teacherName:'Guru Uji',entries:[{date:'2026-12-01',weekday:'Senin',h:true,session1:true,session2:null,session3:false,ev:false,tb:false,arrival:'15:00',departure:'16:30',note:'Uji pratinjau'}],issues:[] };
  else if (path === '/api/students/import') body = { imported:1 };
  else if (path === '/api/registrations' && request.method === 'POST') { const row = { ...registrations[0], ...input, id:`reg-${registrations.length+1}`, state:'baru', version:1, duplicates:[], guardianAccount:null, createdAt:'2026-12-21T03:00:00Z' }; registrations=[row,...registrations]; body=row; }
  else if (path === '/api/registrations') body = registrations;
  else if (/^\/api\/registrations\/[^/]+\/decision$/.test(path)) { const id=path.split('/')[3]; registrations=registrations.map(r=>r.id!==id?r:input.action==='terima'?{...r,state:'diterima',version:r.version+1,classId:input.classId,className:'Kelas Uji',startsOn:input.startsOn,studentId:'s9',guardianUserId:input.guardian.userId??null,guardianUserName:input.guardian.mode==='tautkan'?'Wali Uji':null}:{...r,state:input.action==='tolak'?'ditolak':'dibatalkan',version:r.version+1,decisionReason:input.reason||null}); body=registrations.find(r=>r.id===id); }
  else if (path === '/api/promotions' && request.method === 'POST') body = { naik:input.moves.filter(m=>m.action==='naik').length, lulus:input.moves.filter(m=>m.action==='lulus').length, keluar:input.moves.filter(m=>m.action==='keluar').length };
  else if (path === '/api/promotions') body = promotionFixture(new URL(request.url).searchParams.get('startsOn'));
  else if (path === '/api/recap') { const q=new URL(request.url).searchParams; body = recapFixture(q.get('kind'), q.get('date') ?? '2026-12-01', q.get('periodId')); }
  else if (path === '/api/holidays' && request.method === 'POST') { const created=input.holidays.map((h,i)=>({id:`h${holidays.length+i+1}`,...h,lessons:0})); holidays=[...holidays,...created]; body={created}; }
  else if (path === '/api/holidays') body = holidayCalendar();
  else if (path.startsWith('/api/holidays/')) { const id=path.split('/')[3]; if(request.method==='DELETE') holidays=holidays.filter(h=>h.id!==id); else holidays=holidays.map(h=>h.id===id?{...h,...input}:h); body={id}; }
  else if (path === '/api/periods') body = [{id:'period-1',schoolYear:'2026/2027',semester:1,startsOn:'2026-07-01',endsOn:'2026-12-31'}];
  else body = {};
  return { status:200,body };
}

export async function checkWorkspaceDetails({evaluate,until,viewport,screenshot,key,className,setAccept}) {
  const navigate = async hash => {
    await evaluate(`document.querySelector('nav a[href="${hash}"]').click()`);
    await until(()=>evaluate(`document.querySelector('nav a[href="${hash}"]').getAttribute('aria-current')==='page'`),`workspace ${hash}`);
  };
  const fill = (selector,value,event='input') => evaluate(`{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));}`);
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const hold = path => {
    workspaceFixture.path=path; workspaceFixture.fail=false; workspaceFixture.calls=0;
    let release; workspaceFixture.gate=new Promise(resolve=>release=resolve);
    return release;
  };
  const live = async selector => {
    assert.equal(await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});return !!e?.textContent.trim() && !e.closest('[aria-busy="true"]') && !!e.getClientRects().length})()`),true,`${selector} is visible outside a busy ancestor`);
  };
  const populatedLayout = async (name,selector) => {
    for (const width of [320,390,768,900,1366]) {
      await viewport(width,900);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`${name} fits ${width}`);
      const undersized = await evaluate(`Array.from(document.querySelectorAll(${JSON.stringify(selector+' input:not([type=checkbox]), '+selector+' select, '+selector+' textarea')})).filter(e=>e.getClientRects().length).flatMap(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44?[]:[{tag:e.tagName,type:e.type,width:r.width,height:r.height}]})`);
      assert.deepEqual(undersized,[],`${name} controls ${width}`);
      if (width===390 || width===768) await screenshot(`filled-${name}-${width}.png`);
    }
  };

  await navigate('#akun-akses'); await viewport(390,844);
  await click('#akun-akses button[aria-label="Atur ulang kata sandi Guru Uji"]');
  await until(()=>evaluate('document.querySelector("#account-form").closest("dialog").open'),'password drawer open');
  await fill('#account-form input[type=password]','synthetic-password-123');
  let release=hold('/api/accounts/g1/reset-password');
  setAccept(true); await evaluate('document.querySelector("#account-form").requestSubmit()'); setAccept(false);
  await until(()=>workspaceFixture.calls===1,'password action pending');
  assert.equal(await evaluate('document.querySelector("#account-form button.primary").textContent.trim()'),'Menyimpan...','Pending mutation is announced on its button');
  assert.equal(await evaluate('[...document.querySelectorAll("#account-form input,#account-form .drawer-actions button,#account-form .drawer-close")].every(e=>e.matches(":disabled"))'),true,'Pending mutation locks its fields');
  setAccept(true); await evaluate('document.querySelector("#account-form").requestSubmit()'); setAccept(false);
  assert.equal(workspaceFixture.calls,1,'Duplicate generic write is blocked');
  workspaceFixture.fail=true; release();
  await until(()=>evaluate('!!document.querySelector("#account-form-error[role=alert]")'),'local error');
  await until(()=>evaluate('document.querySelector("#account-form").contains(document.activeElement) && document.activeElement.matches("input")'),'error returns focus to the form');
  assert.equal(await evaluate('(()=>{const r=document.querySelector("#account-form-error").getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()'),true,'Error visible in the drawer');
  assert.equal(await evaluate('document.querySelector("#account-form input[type=password]").value'),'synthetic-password-123','Error keeps the typed password');
  workspaceFixture.fail=false; workspaceFixture.gate=null;
  setAccept(true); await evaluate('document.querySelector("#account-form").requestSubmit()'); setAccept(false);
  await until(()=>evaluate('document.querySelector("#akun-akses .records-feedback[role=status]")?.textContent.includes("berhasil diatur ulang")'),'local success');
  assert.equal(await evaluate('document.querySelector("#account-form").closest("dialog").open'),false,'Successful reset closes the drawer');

  await navigate('#laporan-kelas');
  await populatedLayout('laporan','#laporan-kelas');
  await navigate('#rapor-semester');
  await until(()=>evaluate("!!document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]:not(:disabled)')"),'card list');
  release=hold('/api/report-cards/card-1');
  await evaluate("document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]').click()");
  await until(()=>workspaceFixture.calls===1,'card pending'); await live('#rapor-semester > p[role=status]'); release();
  await until(()=>evaluate('document.querySelectorAll(".score-list input").length===16'),'16 scores loaded');
  await populatedLayout('rapor','#rapor-semester');
  await fill('.score-list input','91');
  await click('nav a[href="#ringkasan"]');
  assert.equal(await evaluate('location.hash'),'#rapor-semester','Dirty report cancels navigation');
  workspaceFixture.fail=true; workspaceFixture.gate=null;
  await click('#rapor-semester .annual-summary .form-actions button');
  await until(()=>evaluate('!!document.querySelector("#rapor-semester [role=alert]")'),'card save error');
  assert.equal(await evaluate('document.querySelector(".score-list input").value'),'91','Error retains edited score');
  workspaceFixture.fail=false;
  await click('#rapor-semester .annual-summary .form-actions button');
  await until(()=>evaluate('document.querySelector("#card-feedback")?.textContent.includes("Draf rapor tersimpan")'),'card save retry');

  await navigate('#presensi-guru');
  await fill('#presensi-guru form input','2026-12-01');
  release=hold('/api/teacher-attendance');
  await fill('#presensi-guru form select','g1','change');
  await until(()=>workspaceFixture.calls===1,'attendance pending'); await live('#presensi-guru > p[role=status]'); release();
  await until(()=>evaluate('!!document.querySelector(".teacher-checks")'),'attendance loaded');
  await populatedLayout('presensi','#presensi-guru');
  await fill('.teacher-checks textarea','Catatan baru');
  await click('nav a[href="#ringkasan"]');
  assert.equal(await evaluate('location.hash'),'#presensi-guru','Dirty attendance cancels navigation');
  workspaceFixture.fail=true; workspaceFixture.gate=null;
  await click('#presensi-guru > .form-actions button');
  await until(()=>evaluate('!!document.querySelector("#presensi-guru [role=alert]")'),'attendance save error');
  assert.equal(await evaluate('document.querySelector(".teacher-checks textarea").value'),'Catatan baru');
  workspaceFixture.fail=false; await click('#presensi-guru > .form-actions button');
  await until(()=>evaluate('document.querySelector("#presensi-guru .notice")?.textContent.includes("Presensi tersimpan")'),'attendance retry');

  const file = async (selector,name,content) => evaluate(`{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(content)}],${JSON.stringify(name)}));const e=document.querySelector(${JSON.stringify(selector)});e.files=dt.files;e.dispatchEvent(new Event('change',{bubbles:true}));}`);
  for (const kind of ['student','teacher','csv']) {
    const id=kind==='student'?'student-history-import':kind==='teacher'?'teacher-history-import':'student-csv';
    const path=kind==='student'?'/api/history/students':kind==='teacher'?'/api/history/teachers':'/api/students/import';
    const action=`#${id} .import-dialog-actions .primary`, feedback=`#${id} .import-feedback`;
    const fileName=kind==='csv'?'santri.csv':'riwayat.xlsx', fileContent=kind==='csv'?`NIS,Nama,Kelas\nNEW-1,Santri Baru,${className}`:'synthetic workbook; parser is not under test';
    // Student imports open from the "Impor data" menu; teacher history from its own button.
    const openImport=async()=>{
      if(kind==='teacher') await click('#teacher-history-open');
      else {
        await click('#student-import-toggle');
        await until(()=>evaluate('!document.querySelector("#student-import-menu").hidden'),'import menu');
        await evaluate(`document.querySelectorAll('#student-import-menu button')[${kind==='csv'?0:2}].click()`);
      }
      await until(()=>evaluate(`document.querySelector('#${id}').open`),'import dialog open');
    };
    await navigate(kind==='teacher'?'#presensi-guru':'#santri-terakses');
    await openImport();
    await file(`#${id} input[type=file]`,fileName,fileContent);
    if (kind==='csv') {
      await fill(`#${id} input[type=date]`,'2026-12-01');
      await until(()=>evaluate(`!!document.querySelector('#${id} input[type=checkbox]')`),'CSV preview');
      await click(`#${id} input[type=checkbox]`);
    } else {
      await fill(`#${id} select`,kind==='teacher'?'g1':'class-1','change');
      if(kind==='student') await fill(`#${id} input:not([type=file])`,'Angk. 1');
    }
    await until(()=>evaluate(`!document.querySelector('${action}').disabled`),'import ready');
    release=hold(path); await click(action);
    await until(()=>workspaceFixture.calls===1,'import pending');
    assert.equal(await evaluate(`[...document.querySelectorAll('#${id} input,#${id} select')].every(e=>e.matches(':disabled'))`),true,'Import context is locked while pending');
    assert.equal(await evaluate(`document.querySelector('#${id} .drawer-close').disabled`),true,'Import dialog cannot close while pending');
    await live(feedback);
    workspaceFixture.fail=true; release();
    await until(()=>evaluate(`document.querySelector('${feedback}').getAttribute('role')==='alert'`),'import error');
    await live(feedback);
    workspaceFixture.fail=false; workspaceFixture.gate=null;
    await click(action);
    if(kind==='csv') {
      await until(()=>evaluate(`document.querySelector('${feedback}').textContent.includes('berhasil diimpor')`),'CSV success');
    } else {
      await until(()=>evaluate(`!!document.querySelector('#${id} table')`),'history preview');
      await populatedLayout(`impor-${kind}`,`#${id}`);
      if(kind==='teacher') await click(`#${id} input[type=checkbox]`);
      await click(action);
      await until(()=>evaluate(`document.querySelector('${feedback}').textContent.includes('berhasil diimpor')`),'history import success');
    }
    await live(feedback);
    assert.equal(await evaluate(`document.querySelector('#${id} [aria-current=step]').textContent.trim()`),'3Selesai','Import dialog reaches the final step');
    await click(action);
    await until(()=>evaluate(`!document.querySelector('#${id}').open`),'finished import closes');
    if(kind!=='csv') {
      await openImport(); await file(`#${id} input[type=file]`,fileName,fileContent);
      await fill(`#${id} input:not([type=file])`,kind==='student'?'Angk. 2':'DES.26');
      await until(()=>evaluate(`!document.querySelector('${action}').disabled`),'second import ready');
      await click('nav a[href="#ringkasan"]');
      assert.equal(await evaluate('location.hash'),kind==='teacher'?'#presensi-guru':'#santri-terakses','Second import context is protected before preview');
      assert.equal(await evaluate(`document.querySelector('#${id}').open`),true,'Declined navigation keeps the import dialog open');
      await click(action);
      await until(()=>evaluate(`!!document.querySelector('#${id} table')`),'second import preview');
      await click('nav a[href="#ringkasan"]');
      assert.equal(await evaluate('location.hash'),kind==='teacher'?'#presensi-guru':'#santri-terakses','Second preview remains protected');
      if(kind==='teacher') await click(`#${id} input[type=checkbox]`);
      await click(action);
      await until(()=>evaluate(`!document.querySelector('#${id} table')`),'second import saved');
      await click(action); await until(()=>evaluate(`!document.querySelector('#${id}').open`),'second import closes');
    }
    // Keyboard: the opener works with Enter, Escape closes a clean import and focus returns to the opener.
    const opener=kind==='teacher'?'teacher-history-open':'student-import-toggle';
    await evaluate(`document.querySelector('#${opener}').focus()`); await key('Enter');
    if(kind!=='teacher') {
      await until(()=>evaluate(`document.activeElement===document.querySelector('#student-import-menu button')`),'import menu keyboard focus');
      await evaluate(`document.querySelectorAll('#student-import-menu button')[${kind==='csv'?0:2}].focus()`); await key('Enter');
    }
    await until(()=>evaluate(`document.querySelector('#${id}').open && document.querySelector('#${id}').contains(document.activeElement)`),'Import dialog opens with keyboard');
    await key('Escape');
    await until(()=>evaluate(`!document.querySelector('#${id}').open && document.activeElement?.id==='${opener}'`),'Escape closes clean import and returns focus');
  }
  workspaceFixture.path=''; workspaceFixture.gate=null; workspaceFixture.fail=false;

  // Hari libur in menu Semester: review the SKB suggestions, keep some, then add a Libur TPQ range.
  await navigate('#periode'); await viewport(1366,900);
  const holidayRows = () => evaluate(`[...document.querySelectorAll('[aria-labelledby=holiday-title] .record-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())`);
  const holidayRequests = () => workspaceFixture.requests.filter(r=>r.path==='/api/holidays' && r.method==='POST');
  await until(async()=>(await holidayRows()).length===1,'holiday list');
  let rows=await holidayRows();
  assert.match(rows[0],/Proklamasi Kemerdekaan.*17 Agu 2026.*Libur nasional.*1 pembelajaran terkirim/,'Kept holiday shows its date, kind and sent lessons');
  const importButton='[aria-labelledby=holiday-title] .holiday-actions .primary';
  assert.equal(await evaluate(`document.querySelector('${importButton}').textContent.trim()`),'Isi libur nasional (3)','Import button counts the suggestions');
  await click(importButton);
  await until(()=>evaluate('document.querySelector("#holiday-import").closest("dialog").open'),'holiday import drawer');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('#holiday-import .holiday-pick input')].map(i=>i.checked)`),[true,true,true],'All suggestions start checked');
  await click('#holiday-import .holiday-pick:nth-of-type(2) input');
  assert.match(await evaluate(`document.querySelector('#holiday-import').closest('dialog').innerText`),/Simpan 2 hari libur/,'Submit names the chosen count');
  await viewport(390,844);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Holiday import fits phone');
  await screenshot('holiday-import-390.png');
  await evaluate('document.querySelector("#holiday-import").requestSubmit()');
  await until(()=>evaluate('!document.querySelector("#holiday-import").closest("dialog").open'),'holiday import closes');
  assert.deepEqual(holidayRequests().at(-1).input.holidays.map(h=>h.startsOn),['2026-08-25','2026-12-25'],'Only the checked suggestions are saved');
  await until(async()=>(await holidayRows()).length===3,'imported holidays listed');
  assert.match(await evaluate(`document.querySelector('[aria-labelledby=holiday-title] .records-feedback').textContent`),/2 hari libur nasional ditambahkan/,'Import confirms');
  assert.equal(await evaluate(`document.querySelector('${importButton}').textContent.trim()`),'Isi libur nasional (1)','The unchecked suggestion stays offered');

  await click('[aria-labelledby=holiday-title] .holiday-actions .outline');
  await until(()=>evaluate('document.querySelector("#holiday-form").closest("dialog").open'),'holiday form drawer');
  await fill('#holiday-form input:not([type=date])','Libur akhir semester');
  await fill('#holiday-form input[type=date]','2026-12-28');
  await fill('#holiday-form label:nth-of-type(4) input[type=date]','2026-12-31');
  skbMissing = true; // the reload after saving now answers as a semester without an SKB list
  await evaluate('document.querySelector("#holiday-form").requestSubmit()');
  await until(()=>evaluate('!document.querySelector("#holiday-form").closest("dialog").open'),'holiday form closes');
  assert.deepEqual(holidayRequests().at(-1).input.holidays,[{name:'Libur akhir semester',kind:'tpq',startsOn:'2026-12-28',endsOn:'2026-12-31'}],'Libur TPQ is saved as a range');
  await until(async()=>(await holidayRows()).length===4,'tpq holiday listed');
  rows=await holidayRows();
  assert.match(rows[3],/Libur akhir semester.*4 hari.*Libur TPQ/,'Range shows its length and kind');
  assert.equal(await evaluate(`document.querySelector('${importButton}').textContent.trim()`),'Daftar SKB 2028 belum tersedia','Without an SKB list the button does not claim the national days are kept');
  assert.equal(await evaluate(`document.querySelector('${importButton}').disabled`),true,'Nothing to import without an SKB list');
  skbMissing = false;
  for (const width of [390,1366]) {
    await viewport(width,900);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Holiday list fits ${width}`);
    await evaluate(`document.querySelector('[aria-labelledby=holiday-title]').scrollIntoView()`);
    await screenshot(`holiday-list-${width}.png`);
  }

  // Rekap TPQ: the month loads by itself; the semester adds the rapor table; exports carry the same query.
  await navigate('#rekap'); await viewport(1366,900);
  await until(()=>evaluate(`document.querySelectorAll('#rekap .recap-table tbody tr').length>=2`),'recap loaded');
  const recapReq = () => workspaceFixture.requests.filter(r=>r.path==='/api/recap').at(-1);
  assert.match(recapReq().query,/kind=Bulanan&date=\d{4}-\d{2}-01/,'Recap opens on the current month');
  const recapText = await evaluate(`document.querySelector('#rekap').innerText.replace(/\\s+/g,' ')`);
  assert.match(recapText,/Santri 18 di 2 kelas.*35 dari 40 terjadwal.*Tunggakan 5.*Kehadiran 83%.*Tidak hadir 17%.*Izin 20 · Sakit 12 · Alpa 18.*Kelancaran 70%.*Adab baik 93%/,'Summary figures in percent');
  assert.match(recapText,/Kelas Uji.*18 \/ 20.*85%.*15%.*72%.*94%/,'Class row shows the percentages');
  assert.match(recapText,/Kelas Dua Belas Panjang Sekali.*17 \/ 20.*—/,'Empty percentages show a dash');
  assert.match(recapText,/Seluruh TPQ/,'Totals row');
  assert.match(recapText,/Santri Uji.*4 dari 8.*50%/,'Santri to follow up');
  assert.equal(await evaluate(`!!document.querySelector('#recap-rapor-title')`),false,'No rapor table for a month');
  const links = await evaluate(`[...document.querySelectorAll('#rekap .report-exports a')].map(a=>a.getAttribute('href'))`);
  assert.equal(links.length,2,'Excel and print links');
  assert.match(links[0],/^\/api\/recap\?kind=Bulanan&date=.*&format=excel$/,'Excel link'); assert.match(links[1],/^\/rekap-tpq\?kind=Bulanan&date=/,'Print link');
  for (const width of [390,1366]) {
    await viewport(width,900);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Recap fits ${width}`);
    await screenshot(`recap-month-${width}.png`);
  }
  await fill('#rekap .recap-filters select','Semester','change');
  await until(()=>evaluate(`!!document.querySelector('#recap-rapor-title')`),'semester recap');
  assert.match(recapReq().query,/kind=Semester&periodId=period-1/,'Semester uses the running semester');
  assert.match(await evaluate(`document.querySelector('#rekap').innerText.replace(/\\s+/g,' ')`),/Rapor per kelas.*Kelas Uji.*6.*1.*1.*1.*85,3.*A 4 · B 2/,'Rapor per class');
  await viewport(390,844);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Semester recap fits phone');
  await screenshot('recap-semester-390.png');
  await fill('#rekap .recap-filters select','Pekanan','change');
  await until(()=>/kind=Pekanan/.test(recapReq().query),'weekly recap requested');

  // Kenaikan kelas: a class-wide choice fills every pending santri, one santri is overridden, the summary warns, and saving sends only the moves.
  await navigate('#kelas'); await viewport(1366,900);
  await until(()=>evaluate(`!!document.querySelector('a[href="#kelas/kenaikan"]')`),'kenaikan link');
  await click('a[href="#kelas/kenaikan"]');
  await until(()=>evaluate(`document.querySelectorAll('.promotion-table tbody tr').length===3`),'promotion plan loaded');
  const promotionReqs = () => workspaceFixture.requests.filter(r=>r.path==='/api/promotions');
  assert.match(promotionReqs().at(-1).query,/periodId=period-1&startsOn=2026-07-01/,'Plan starts on the first day of the semester');
  let promoText = await evaluate(`document.querySelector('.promotion').innerText.replace(/\\s+/g,' ')`);
  assert.match(promoText,/per 30 Juni 2026 pindah mulai 1 Juli 2026.*2025\/2026 semester 2/,'Plan explains its dates and reference semester');
  assert.match(promoText,/Santri Uji.*92%.*22 dari 24.*Jilid 3 hal\. 40.*Disahkan · A · 88,5/,'Reference figures per santri');
  assert.match(promoText,/Santri Selesai.*Sudah diproses/,'Processed santri cannot be chosen again');
  const classOptions = await evaluate(`[...document.querySelector('.promotion-class-head select').options].map(o=>o.textContent)`);
  assert.deepEqual(classOptions,['Tetap di Kelas Uji','Naik ke Kelas Empat','Lulus'],'Only other active classes are targets');
  assert.equal(await evaluate(`document.querySelector('.promotion-summary button.primary').disabled`),true,'Nothing to save before a choice');
  await fill('.promotion-class-head select','class-2','change');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('.promotion-table tbody select')].map(s=>s.value)`),['class-2','class-2'],'Class choice fills every pending santri');
  await fill('.promotion-table tbody tr:nth-child(2) select','keluar','change');
  promoText = await evaluate(`document.querySelector('.promotion-summary').innerText.replace(/\\s+/g,' ')`);
  assert.match(promoText,/Naik kelas 1 Tetap 0 Lulus 0 Keluar 1 Sudah diproses 1/,'Summary counts');
  assert.match(promoText,/1 santri yang dipindahkan belum memiliki rapor yang disahkan/,'Unapproved rapor is a warning only');
  assert.match(promoText,/Pindah angkatan: Kelas Uji → Kelas Empat/,'Cross-angkatan move is flagged');
  for (const width of [390,1366]) {
    await viewport(width,900);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Kenaikan kelas fits ${width}`);
    assert.equal(await evaluate(`document.querySelector('main .promotion-summary button.primary').disabled`),false,`Save is available at ${width}`);
    await evaluate(`document.querySelector('.promotion-class').scrollIntoView()`);
    await screenshot(`promotion-${width}.png`);
  }
  setAccept(true); await click('.promotion-summary button.primary');
  await until(()=>promotionReqs().some(r=>r.method==='POST'),'promotion saved'); setAccept(false);
  assert.deepEqual(promotionReqs().find(r=>r.method==='POST').input,{ periodId:'period-1', startsOn:'2026-07-01', moves:[
    { studentId:'s1', fromClassId:'class-1', action:'naik', classId:'class-2' }, { studentId:'s2', fromClassId:'class-1', action:'keluar' }] },'Only the chosen moves are sent');
  await until(()=>evaluate(`/Kenaikan kelas tersimpan: 1 naik kelas, 0 lulus, 1 keluar/.test(document.querySelector('.promotion .records-feedback').textContent)`),'saved message');

  // Pendaftaran: warnings on the open applicant, a new applicant sends the biodata, rejecting needs a reason, accepting links the existing wali.
  await navigate('#pendaftaran'); await viewport(1366,900);
  await until(()=>evaluate(`document.querySelectorAll('#pendaftaran .registration-row').length===1`),'registrations loaded');
  let regText = await evaluate(`document.querySelector('#pendaftaran').innerText.replace(/\\s+/g,' ')`);
  assert.match(regText,/Hasan Calon.*Wali Wali Uji · 081234567890.*Kemungkinan sudah terdaftar: Hasan Calon \(Kelas Uji\).*akun wali Wali Uji.*Baru/,'Open applicant with warnings');
  await click('#pendaftaran .records-add');
  await until(()=>evaluate('!!document.querySelector("#registration-form")?.closest("dialog")?.open'),'registration form');
  await evaluate('document.querySelector("#registration-form").requestSubmit()');
  assert.match(await evaluate('document.querySelector("#registration-form").closest("dialog").innerText'),/Isi nama calon santri, nama wali, dan No\. HP wali/,'Required fields are explained');
  const regField = (label,value,event='input') => evaluate(`(()=>{const l=[...document.querySelectorAll('#registration-form label')].find(l=>l.firstChild.textContent.trim()===${JSON.stringify(label)});const e=l.querySelector('input,select,textarea');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));})()`);
  await regField('Nama calon santri','Zaid Baru'); await regField('Nama wali','Bu Aminah'); await regField('No. HP wali','08987654321');
  await regField('Jenis kelamin','L','change'); await regField('Tanggal lahir','2019-05-06');
  assert.equal(await evaluate(`[...document.querySelectorAll('#registration-form label')].some(l=>l.firstChild.textContent.trim()==='No. HP orang tua')`),false,'Parent phone is not asked twice');
  await evaluate('document.querySelector("#registration-form").requestSubmit()');
  await until(()=>workspaceFixture.requests.some(r=>r.path==='/api/registrations'&&r.method==='POST'),'registration created');
  const created = workspaceFixture.requests.find(r=>r.path==='/api/registrations'&&r.method==='POST').input;
  assert.deepEqual([created.studentName,created.guardianName,created.guardianPhone,created.profile.gender,created.profile.birthDate,created.profile.parentPhone,Object.keys(created.profile).length],['Zaid Baru','Bu Aminah','08987654321','L','2019-05-06','08987654321',18],'Full biodata with the guardian phone as parent phone');
  await until(()=>evaluate(`document.querySelectorAll('#pendaftaran .registration-row').length===2`),'new applicant listed');
  await click('#pendaftaran button[aria-label="Tolak Zaid Baru"]');
  await until(()=>evaluate('!!document.querySelector("#registration-decision")?.closest("dialog")?.open'),'reject form');
  await evaluate('document.querySelector("#registration-decision").requestSubmit()');
  assert.match(await evaluate('document.querySelector("#registration-decision").closest("dialog").innerText'),/Isi alasan penolakan/,'Reject needs a reason');
  await fill('#registration-decision textarea','Kuota kelas penuh');
  await evaluate('document.querySelector("#registration-decision").requestSubmit()');
  await until(()=>evaluate(`/Pendaftar “Zaid Baru” ditolak/.test(document.querySelector('#pendaftaran .records-feedback').textContent)`),'rejected');
  await click('#pendaftaran button[aria-label="Terima Hasan Calon"]');
  await until(()=>evaluate('!!document.querySelector("#registration-decision")?.closest("dialog")?.open'),'accept form');
  assert.equal(await evaluate('document.querySelector("#registration-decision input[value=tautkan]").checked'),true,'Existing wali account is preselected');
  assert.match(await evaluate('document.querySelector("#registration-decision").closest("dialog").innerText'),/Periksa dulu: santri dengan nama dan tanggal lahir yang sama/,'Duplicate warning before accepting');
  for (const width of [390,1366]) { await viewport(width,900); assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Accept form fits ${width}`); await screenshot(`registration-accept-${width}.png`); }
  await fill('#registration-decision select','class-1','change');
  await evaluate('document.querySelector("#registration-decision").requestSubmit()');
  await until(()=>workspaceFixture.requests.some(r=>/\/api\/registrations\/reg-1\/decision/.test(r.path)),'accepted');
  const decided = workspaceFixture.requests.find(r=>/\/api\/registrations\/reg-1\/decision/.test(r.path)).input;
  assert.deepEqual(decided,{ version:1, action:'terima', classId:'class-1', startsOn:new Date().toLocaleDateString('en-CA'), nis:'', guardian:{ mode:'tautkan', userId:'w1' } },'Accept sends class, date and the wali link');
  await until(()=>evaluate(`/“Hasan Calon” diterima di Kelas Uji.*Terhubung dengan akun wali Wali Uji/.test(document.querySelector('#pendaftaran .records-feedback').textContent)`),'accepted message');
  await click('#pendaftaran .records-filter button:last-child');
  regText = await evaluate(`document.querySelector('#pendaftaran').innerText.replace(/\\s+/g,' ')`);
  assert.match(regText,/Alasan: Kuota kelas penuh.*Ditolak/,'Decided applicants stay as history');
  for (const width of [390,1366]) { await viewport(width,900); assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Registration list fits ${width}`); await screenshot(`registration-list-${width}.png`); }
  await navigate('#ringkasan'); await viewport(1366,900);
}
