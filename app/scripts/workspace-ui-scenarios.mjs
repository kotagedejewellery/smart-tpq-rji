// Synthetic UI fixtures: every request is intercepted, including writes and file imports.
import assert from 'node:assert/strict';
import { reportComponents } from '../src/lib/report-scoring.ts';

export const workspaceFixture = { fail: false, path: '', gate: null, calls: 0, requests: [], teacherEmpty: false };
export function setCardState(state) { card = { ...card, state, attendance: { hadir: 1, izin: 0, sakit: 0, alpa: 0, percent: 100 }, approvedAt: '2026-12-01T00:00:00Z', approvedByName: 'Admin Uji' }; }
export function reportFixture() { return approvedSnapshot ?? card; }
export function resetRoleCard(state) { approvedSnapshot=null; card={...card,id:'card-1',revision:1}; setCardState(state); }
let approvedSnapshot = null;
let card = {
  id: 'card-1', studentId: 's1', studentName: 'Santri Uji', studentNis: 'TEST-1', className: 'Kelas Uji',
  schoolYear: '2026/2027', semester: 1, revision: 1, state: 'draft', version: 1,
  periodStart: '2026-07-01', periodEnd: '2026-12-31', components: reportComponents, adabTally: { baik: 18, dinilai: 20 },
  scores: Object.fromEntries(reportComponents.map(c => [c.id, 8000])), jilid: '3', memorization: 'Surat pendek',
  advice: 'Terus berlatih membaca.', returnReason: null, averageTenths: 800, grade: 'B', attendance: null
};
const queuedCard = () => ({...card,id:'next-card',studentId:'s2',studentName:'Santri Kedua',state:'submitted'});
let teacher = { date: '2026-12-01', version: 1, h: true, session1: true, session2: false, session3: null, ev: false, tb: false, arrival: '15:00', departure: '16:30', note: 'Catatan uji' };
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
  if (!['/api/report-cards','/api/report-cards/card-1','/api/report-cards/card-1/action','/api/teacher-attendance','/api/teacher-attendance/recap','/api/teacher-attendance/schedule','/api/history/students','/api/history/teachers','/api/students/import','/api/accounts/g1/reset-password','/api/periods'].includes(path)) return null;
  const input = request.postData ? JSON.parse(request.postData) : {};
  let body;
  if (path === '/api/report-cards') body = request.method === 'POST' ? card : workspaceFixture.noCards ? [] : workspaceFixture.newerCardList ? [{...card,state:'approved',version:card.version+1,averageTenths:950,grade:'A'}] : [card,...(approvedSnapshot?[approvedSnapshot]:[])];
  else if (path === '/api/report-cards/card-1/action') { if(input.action==='revise') { approvedSnapshot=structuredClone(card); card={...card,id:'card-2',revision:card.revision+1,state:'draft',attendance:null}; return {status:200,body:card}; } card = {...card, state: {submit:'submitted',return:'returned',approve:'approved',revise:'draft'}[input.action], version:card.version+1, returnReason:input.reason}; setCardState(card.state); body=card; }
  else if (path === '/api/report-cards/card-1') {
    if (request.method === 'PUT') card = { ...card, ...input, version: card.version + 1, scores: Object.fromEntries(Object.entries(input.scores).map(([id,value])=>[id,Math.round(Number(value)*100)])) };
    body = approvedSnapshot ?? card;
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
  else if (path === '/api/teacher-attendance/recap') body = { month: new URL(request.url).searchParams.get('month'), teachers: [{ teacherId:'g1', name:'Guru Uji', hadir:12, totalJam:35, scheduledDays:25, percent:48, averageMinutes:235, weeklyMinutes:1410, monthlyMinutes:5640 }] };
  else if (path === '/api/history/students') body = input.confirmed ? { imported:1,sessions:1 } : { className:'Kelas Uji',sheet:'Angk. 1',entries:[{date:'2026-12-01',name:'Santri Uji',nis:'TEST-1',attendance:'Hadir'}],issues:[] };
  else if (path === '/api/history/teachers') body = input.confirmed ? { imported:1 } : { kind:input.kind,sourceName:'Guru Sumber',teacherName:'Guru Uji',entries:[{date:'2026-12-01',weekday:'Senin',h:true,session1:true,session2:null,session3:false,ev:false,tb:false,arrival:'15:00',departure:'16:30',note:'Uji pratinjau'}],issues:[] };
  else if (path === '/api/students/import') body = { imported:1 };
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
  await until(()=>evaluate('document.querySelectorAll(".score-list input").length===17'),'17 scores loaded');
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
  await navigate('#ringkasan'); await viewport(1366,900);
}
