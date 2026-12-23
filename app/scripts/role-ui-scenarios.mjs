// Browser-only role fixtures; never send writes to an operational API.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import { stringify } from 'devalue';
import { reportWorkbook, studentProgressWorkbook } from '../src/lib/server/report-excel.ts';
import { toCsv } from '../src/lib/operations.ts';
import { workspaceFixture, reportFixture, setCardState, resetRoleCard } from './workspace-ui-scenarios.mjs';

export async function exportResponse(request) {
  const url=new URL(request.url), path=url.pathname;
  if(!['/api/reports/export','/api/reports/excel','/api/progress/export'].includes(path)) return null;
  if(workspaceFixture.downloadFailure) return {responseCode:503,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from('{}').toString('base64')};
  const row={date:'2026-12-01',number:1,name:'Santri Uji',nis:'TEST-1',className:'Kelas Uji',attendance:'Hadir',jilid:'3',page:12,fluency:'Lancar',note:'Catatan uji'};
  const excel=path.endsWith('/excel') || url.searchParams.get('format')==='excel';
  const buffer=excel ? await (path==='/api/progress/export' ? studentProgressWorkbook([row],row.name,row.nis,'Semua','') : reportWorkbook([row],row.className,'Bulanan',row.date)) : Buffer.from(toCsv([['Nama','NIS'],[row.name,row.nis]]));
  return {responseCode:200,responseHeaders:[{name:'Content-Type',value:excel?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'text/csv; charset=utf-8'},{name:'Content-Disposition',value:`attachment; filename="uji.${excel?'xlsx':'csv'}"`}],body:Buffer.from(buffer).toString('base64')};
}

export function printResponse(request) {
  const path = new URL(request.url).pathname;
  if (!path.endsWith('/__data.json') || !/^\/(rapor|perkembangan|laporan-kelas)\//.test(path)) return null;
  if(workspaceFixture.pageErrorStatus) return {status:200,body:{type:'data',nodes:[null,{type:'error',error:{status:workspaceFixture.pageErrorStatus,message:'Synthetic page failure'}}]}};
  const rows = [{date:'2026-12-01',number:1,studentId:'s1',name:'Santri Uji',nis:'TEST-1',className:'Kelas Uji',attendance:'Hadir',jilid:'3',page:12,fluency:'Lancar',note:'Catatan perkembangan'}];
  const report = path.startsWith('/rapor/') ? reportFixture() : {name:'Santri Uji',nis:'TEST-1',className:'Kelas Uji',rows};
  return {status:200,body:{type:'data',nodes:[null,{type:'data',data:JSON.parse(stringify({report,period:'Bulanan',date:'2026-12-01'})),uses:{}}]}};
}

function controls({evaluate,until}) {
  const fill = (selector,value,event='input') => evaluate(`{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};if(e.tagName==='SELECT')e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));}`);
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const button = async (area,label) => {
    const expression=`Array.from(document.querySelectorAll(${JSON.stringify(area+' button')})).find(e=>e.textContent.trim()===${JSON.stringify(label)})`;
    await until(()=>evaluate(`!!(${expression}) && !(${expression}).disabled`),`${label} ready`);
    await evaluate(`(${expression}).click()`);
  };
  const navigate = async hash => { await click(`nav a[href="${hash}"]`); await until(()=>evaluate(`document.querySelector('nav a[href="${hash}"]')?.getAttribute('aria-current')==='page'`),`role navigation ${hash}`); };
  return {fill,click,button,navigate};
}

export async function checkAdminForms(api) {
  const {evaluate,until,setAccept} = api;
  const {fill,navigate,click} = controls(api);
  const section = title => `section[aria-labelledby=${title}]`;
  const drawerOpen = id => evaluate(`document.querySelector('#${id}').closest('dialog').open`);
  const openDrawer = async (opener,id) => { await until(()=>evaluate(`document.querySelector(${JSON.stringify(opener)})?.disabled===false`),`${id} opener ready`); await click(opener); await until(()=>drawerOpen(id),`${id} drawer open`); };
  const closeDrawer = async id => { await click(`#${id} .drawer-close`); await until(async()=>!await drawerOpen(id),`${id} drawer closed`); };
  // Record forms live in drawers: [view, opener, form id, list section, fields, API path, success text].
  const forms = [
    ['#kelas',`${section('class-list-title')} .records-add`,'class-form','class-list-title',[['#class-form input','Kelas Baru']],'/api/classes','Kelas Baru'],
    ['#santri-terakses',`${section('student-list-title')} .records-add`,'student-form','student-list-title',[['#student-form .drawer-fields label:nth-child(1) input','Santri Baru'],['#student-form select','class-1'],['#student-form input[type=date]','2026-12-01']],'/api/students','Santri Baru'],
    ['#santri-terakses','button[aria-label="Ubah santri Santri Uji"]','student-form','student-list-title',[['#student-form .drawer-fields label:nth-child(1) input','Nama diperbarui']],'/api/students/s1','Nama diperbarui'],
    ['#santri-terakses','button[aria-label="Pindahkan santri Santri Uji"]','student-form','student-list-title',[['#student-form select','class-1'],['#student-form input[type=date]','2026-12-02']],'/api/students/s1/transfer','dipindahkan'],
    ['#periode',`${section('period-list-title')} .records-add`,'period-form','period-list-title',[['#period-form label:nth-child(1) input','2027/2028'],['#period-form select','1'],['#period-form label:nth-child(3) input','2027-07-01'],['#period-form label:nth-child(4) input','2027-12-31']],'/api/periods','berhasil dibuat'],
    ['#periode','button[aria-label^="Ubah semester"]','period-form','period-list-title',[['#period-form label:nth-child(1) input','2027/2028'],['#period-form label:nth-child(3) input','2027-07-01'],['#period-form label:nth-child(4) input','2027-12-31']],'/api/periods/period-1','berhasil diperbarui'],
    ['#akun-akses',`${section('account-list-title')} .records-add`,'account-form','account-list-title',[['#account-form .drawer-fields label:nth-child(1) input','Wali Baru'],['#account-form input[type=email]','wali@example.test'],['#account-form input[type=password]','synthetic-password-123']],'/api/accounts','Wali Baru'],
    ['#akun-akses',`${section('link-list-title')} .records-add`,'account-form','link-list-title',[['#account-form .drawer-fields label:nth-child(1) select','w1'],['#account-form .drawer-fields label:nth-child(2) select','s1']],'/api/access-links','berhasil diberikan'],
    ['#mudir',`${section('mudir-title')} .records-add`,'mudir-form','mudir-title',[['#mudir-form .drawer-fields label:nth-child(1) input','Mudir Baru, S.Pd'],['#mudir-form input[type=date]','2099-07-01']],'/api/mudir','Mudir Mudir Baru, S.Pd dicatat'],
    ['#guru',`${section('teacher-list-title')} .records-add`,'teacher-form','teacher-list-title',[['#teacher-form .drawer-fields label:nth-child(1) input','Guru Baru'],['#teacher-form input[type=email]','guru@example.test'],['#teacher-form input[type=password]','synthetic-password-123']],'/api/teachers','Guru Baru']
  ];
  for(const [hash,opener,id,list,fields,path,success] of forms) {
    await navigate(hash);
    await openDrawer(opener,id);
    for(const [selector,value] of fields) {
      const tag=await evaluate(`document.querySelector(${JSON.stringify(selector)})?.tagName`);
      assert.ok(tag,`${id} field ${selector}`);
      await fill(selector,value,tag==='SELECT'?'change':'input');
    }
    await until(()=>evaluate(`!!document.querySelector('#${id} .drawer-dirty')`),`${path} dirty notice`);
    await click('nav a[href="#ringkasan"]');
    assert.equal(await evaluate('location.hash'),hash,`${path} cancels leaving unsaved form`);
    assert.equal(await drawerOpen(id),true,`${path} keeps its drawer after cancelled navigation`);
    assert.equal(await evaluate(`document.querySelector('#${id}').checkValidity()`),true,`${path} valid fixture: ${await evaluate(`[...document.querySelector('#${id}').elements].filter(e=>e.validity&&!e.validity.valid).map(e=>({value:e.value,message:e.validationMessage}))`)}`);
    workspaceFixture.path=path; workspaceFixture.fail=true;
    setAccept(true); await evaluate(`document.querySelector('#${id}').requestSubmit()`); setAccept(false);
    await until(()=>evaluate(`document.querySelector('#${id}-error')?.getAttribute('role')==='alert'`),`${path} error`);
    assert.equal(await evaluate(`!!document.querySelector('#${id} .drawer-dirty')`),true,`${path} retains dirty on error`);
    workspaceFixture.fail=false;
    setAccept(true); await evaluate(`document.querySelector('#${id}').requestSubmit()`); setAccept(false);
    await until(()=>evaluate(`document.querySelector('${section(list)} .records-feedback')?.textContent.includes(${JSON.stringify(success)})`),`${path} save`);
    assert.equal(await drawerOpen(id),false,`${path} closes after save`);
    assert.equal(await evaluate(`!!document.querySelector('#${id} .drawer-dirty')`),false,`${path} clean after save`);
  }
  // A temporary NIS typed for one student is kept on cancel and never carried into the next opening.
  const nis='#student-form .drawer-fields label:nth-child(2) input';
  await navigate('#santri-terakses');
  await openDrawer('button[aria-label="Ubah santri Santri Uji"]','student-form');
  await fill(nis,'NIS-BELUM-DISIMPAN');
  await click('#student-form .drawer-close');
  assert.equal(await drawerOpen('student-form'),true,'Cancel keeps student drawer');
  assert.equal(await evaluate(`document.querySelector(${JSON.stringify(nis)}).value`),'NIS-BELUM-DISIMPAN','Cancel keeps NIS');
  setAccept(true); await closeDrawer('student-form'); setAccept(false);
  await openDrawer('button[aria-label="Ubah santri Santri Uji"]','student-form');
  assert.equal(await evaluate(`document.querySelector(${JSON.stringify(nis)}).value`),'','Reopening clears previous unsaved NIS');
  await closeDrawer('student-form');
  // Reverting an edit leaves the form clean, so closing it asks nothing.
  await navigate('#kelas'); await openDrawer(`${section('class-list-title')} .records-add`,'class-form');
  await fill('#class-form input','Belum tersimpan');
  await fill('#class-form input','');
  assert.equal(await evaluate(`!!document.querySelector('#class-form .drawer-dirty')`),false,'Reverted input is clean');
  await closeDrawer('class-form');
  await navigate('#ringkasan');
  setAccept(false);
}

export async function checkMatrixSync(api) {
  const {evaluate,until,setAccept}=api;
  const {navigate,click,fill,button}=controls(api);
  resetRoleCard('draft');workspaceFixture.matrixExtra=true;
  await navigate('#rapor-semester');
  await click('.class-card-workspace summary');
  await fill('.class-card-workspace select','class-1','change');
  await fill('.class-card-workspace label:last-child select','period-1','change');
  await button('.class-card-workspace','Muat ulang');
  await until(()=>evaluate('document.querySelectorAll(".report-matrix tbody tr").length===2'),'two-row matrix');
  if(await evaluate('innerWidth>760')) assert.equal(await evaluate('getComputedStyle(document.querySelector(".report-matrix tbody tr td:last-child")).position'),'sticky','Row status and Simpan draf stay in view on desktop');
  const first='.report-matrix tbody tr:first-child',second='.report-matrix tbody tr:last-child';
  await fill(second+' input','88');
  await button(first,'Buka rapor');
  await until(()=>evaluate('document.querySelectorAll(".score-list input").length===16'),'individual editor ready');
  await fill('.score-list input','89');await button('.annual-summary','Simpan draf');
  await until(()=>evaluate(`document.querySelector('${first} input').value==='89'`),'clean matrix row follows individual save');
  assert.equal(await evaluate(`document.querySelector('${second} input').value`),'88','Other dirty row preserved');
  await fill(first+' input','90');await fill('.score-list input','92');await button('.annual-summary','Simpan draf');
  await until(()=>evaluate(`document.querySelector('${first} .row-feedback').textContent.includes('Data rapor berubah')`),'dirty row conflict marked');
  assert.equal(await evaluate(`document.querySelector('${first} input').value`),'90','Same-row dirty value retained');
  assert.equal(await evaluate(`document.querySelector('${first} .row-actions button').disabled`),true,'Stale dirty row cannot overwrite server');
  await fill(first+' input','90.5');
  assert.match(await evaluate(`document.querySelector('${first} .row-feedback').textContent`),/muat ulang/i,'Editing stale values retains recovery instruction');
  setAccept(true);await navigate('#ringkasan');setAccept(false);await navigate('#rapor-semester');
  assert.match(await evaluate(`document.querySelector('${first} .row-feedback').textContent`),/muat ulang/i,'Discard preserves stale recovery instruction');
  assert.equal(await evaluate(`document.querySelector('${first} .row-actions button').disabled`),true,'Discard cannot unlock a stale baseline');
  setAccept(true);await button('.class-card-workspace','Muat ulang');setAccept(false);
  await until(()=>evaluate(`document.querySelector('${first} input').value==='92'`),'explicit reload resolves stale editor');
  setAccept(true);await button('.annual-summary','Ajukan rapor');setAccept(false);
  await until(()=>evaluate(`document.querySelector('${first} td:last-child strong').textContent==='Diajukan'`),'matrix follows submission');
  setAccept(true);await button('.annual-summary','Sahkan rapor');setAccept(false);
  await until(()=>evaluate(`document.querySelector('${first} td:last-child strong').textContent==='Disahkan'`),'matrix follows approval');
  assert.equal(await evaluate(`document.querySelector('${first} input').disabled`),true,'Approved matrix locks values');
  setAccept(true);await button('.annual-summary','Buat revisi');setAccept(false);
  await until(()=>evaluate(`document.querySelector('${first} td:last-child strong').textContent==='Draf'&&!document.querySelector('${first} input').disabled`),'matrix follows new revision');
  workspaceFixture.matrixElsewhere=true;
  await button('.class-card-workspace','Muat ulang');
  await until(()=>evaluate('document.querySelector(".report-matrix").textContent.includes("Rapor tersedia pada kelas lain")'),'transferred report status');
  assert.equal(await evaluate('[...document.querySelectorAll(".report-matrix button")].some(e=>e.textContent==="Buat draf")'),false,'Existing other-class report cannot be recreated');
  workspaceFixture.matrixElsewhere=false;workspaceFixture.matrixExtra=false;resetRoleCard('draft');
  await button('.class-card-workspace','Muat ulang');
  await until(()=>evaluate('document.querySelectorAll(".report-matrix tbody tr").length===1'),'matrix fixture reset');
  await click('.class-card-workspace summary');await navigate('#ringkasan');
}

export async function checkRoleFlows(api) {
  const {role,evaluate,until,viewport,screenshot,key,send,setAccept,download} = api;
  workspaceFixture.roleFlows=true;
  const {fill,click,button,navigate} = controls(api);
  const layout = async name => {
    for(const width of [320,390,768,1366,1920]) {
      await viewport(width,900);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`${role} ${name} ${width}`);
      if(width===390 || (name==='rapor'&&width===1366)) await screenshot(`${role}-${name}-${width}.png`);
    }
  };
  const print = async (selector,backHash,name) => {
    await evaluate(`{const a=document.querySelector(${JSON.stringify(selector)});a.removeAttribute('target');a.click();}`);
    await until(()=>evaluate('!!document.querySelector(".official-report")'),`${role} ${name} rendered`);
    await layout(name);
    await evaluate('window.__printCalls=0;window.print=()=>window.__printCalls++');
    await evaluate('document.querySelector(".print-controls button").focus()'); await key('Enter');
    assert.equal(await evaluate('window.__printCalls'),1,'Keyboard activates print');
    await send('Emulation.setEmulatedMedia',{media:'print'});
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".print-controls")).display'),'none','Print controls absent on paper');
    const pdf=await send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});
    assert.ok(Buffer.from(pdf.data,'base64').subarray(0,5).toString()==='%PDF-','Printable PDF generated');
    if(name==='cetak-rapor') {
      const bytes=Buffer.from(pdf.data,'base64');
      assert.equal((bytes.toString('latin1').match(/\/Type \/Page\b/g)||[]).length,1,'Normal semester report fits one A4 page');
      const box=bytes.toString('latin1').match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/);
      assert.ok(box && Math.abs(Number(box[1])-595.28)<1 && Math.abs(Number(box[2])-841.89)<1,'A4 portrait dimensions within browser rounding');
      await writeFile(resolve(process.env.DASHBOARD_TEST_OUTPUT||'../.impeccable/dashboard',`${role}-rapor-a4.pdf`),bytes);
      await viewport(794,1123);await screenshot(`${role}-rapor-print.png`);
      await evaluate(`{const notes=document.querySelectorAll('.rapor-table .capaian, .rapor-advice p');notes[0].textContent='\u0633\u0648\u0631\u0629 \u0627\u0644\u0625\u062e\u0644\u0627\u0635';notes[1].textContent='Catatan panjang untuk memastikan seluruh nasihat tercetak. '.repeat(35);}`);
      const long=await send('Page.printToPDF',{printBackground:true,preferCSSPageSize:true});
      assert.ok((Buffer.from(long.data,'base64').toString('latin1').match(/\/Type \/Page\b/g)||[]).length>1,'Long advice continues across pages');
      await writeFile(resolve(process.env.DASHBOARD_TEST_OUTPUT||'../.impeccable/dashboard',`${role}-rapor-long.pdf`),Buffer.from(long.data,'base64'));
    }
    await send('Emulation.setEmulatedMedia',{media:''});
    assert.equal(await evaluate('document.querySelector(".print-controls a").getAttribute("href")'),`/akses${backHash}`);
    await click('.print-controls a');
    await until(()=>evaluate(`!!document.querySelector('nav a[href="${backHash}"][aria-current="page"]')`),'return from print');
  };

  await navigate('#rapor-semester');
  assert.equal(await evaluate('!!document.querySelector(".class-card-workspace")'),role!=='wali','Class matrix restricted to admin and guru');
  if(role!=='wali') {
    resetRoleCard('draft');
    setAccept(true); await evaluate("document.querySelector('#rapor-semester .report-back a')?.click()"); await until(()=>evaluate('!document.querySelector("#rapor-semester .report-class-list").hidden'),'class list shown'); setAccept(false); // An open card replaces the class list.
    await click('.class-card-workspace summary');
    await fill('.class-card-workspace select','class-1','change');
    await fill('.class-card-workspace label:last-child select','period-1','change');
    await button('.class-card-workspace','Muat ulang');
    await until(()=>evaluate('document.querySelectorAll(".report-matrix input").length===16'),'class score matrix loaded');
    await layout('matrix');
    assert.equal(await evaluate(`(()=>{const e=document.querySelector('.report-matrix input'),s=getComputedStyle(e),cell=e.closest('td').getBoundingClientRect(),r=e.getBoundingClientRect();return e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)>=65 && r.right<=cell.right})()`),true,'Matrix decimals and spinner fit without overlapping adjacent cells');
    await fill('.report-matrix input','100.00');
    await screenshot(`${role}-matrix-decimal.png`);
    await fill('.report-matrix input','91.25');
    assert.equal(await evaluate('[...document.querySelectorAll(".report-matrix button")].find(e=>e.textContent==="Buka rapor").disabled'),true,'Save dirty row before opening another editor');
    await click('nav a[href="#ringkasan"]');
    assert.equal(await evaluate('location.hash'),'#rapor-semester','Cancelled navigation retains matrix');
    workspaceFixture.path='/api/report-cards/card-1';workspaceFixture.fail=true;workspaceFixture.status=409;
    await button('.report-matrix','Simpan draf');
    await until(()=>evaluate('document.querySelector("#class-card-feedback").getAttribute("role")==="alert"'),'matrix conflict');
    assert.equal(await evaluate('document.querySelector(".report-matrix input").value'),'91.25','Conflict preserves numeric draft');
    workspaceFixture.fail=false;workspaceFixture.status=undefined;
    workspaceFixture.path='/api/report-cards/class';workspaceFixture.fail=true;
    await button('.report-matrix','Simpan draf');
    await until(()=>evaluate('document.querySelector("#class-card-feedback").textContent.includes("rekap belum")'),'saved row with recap failure');
    const writes=workspaceFixture.requests.filter(r=>r.path==='/api/report-cards/card-1'&&r.method==='PUT').length;
    workspaceFixture.fail=false;
    await button('#class-card-feedback','Muat ulang rekap');
    await until(()=>evaluate('document.querySelector("#class-card-feedback").textContent.includes("berhasil diperbarui")'),'recap recovered');
    assert.equal(workspaceFixture.requests.filter(r=>r.path==='/api/report-cards/card-1'&&r.method==='PUT').length,writes,'Recap retry does not repeat mutation');
    workspaceFixture.newerCardList=true;
    await button('.report-matrix','Buka rapor');
    await until(()=>evaluate('document.activeElement.matches("#rapor-semester .annual-summary h3")'),'matrix opens editor with keyboard focus');
    assert.equal(await evaluate('document.querySelector(".report-history tbody td").textContent'),'95','Older detail cannot overwrite newer approved list snapshot');
    workspaceFixture.newerCardList=false;
    await click('.class-card-workspace summary');
    workspaceFixture.path='';
  }

  if(role!=='wali') {
    workspaceFixture.lessonPrevious={date:'2026-11-30',jilid:'2',page:20,fluency:'Lancar'};
    await navigate('#pembelajaran');
    await fill('#pembelajaran > label select','class-1','change');
    await until(()=>evaluate('!!document.querySelector("#pembelajaran .lesson-list button:not(:disabled)")'),'assigned lesson');
    await evaluate(`{const e=document.querySelector('#pembelajaran .lesson-list button:not(:disabled)');e.click();}`);
    await until(()=>evaluate('!!document.querySelector("#pembelajaran .lesson-fields")'),'lesson loaded');
    await layout('pembelajaran');
    assert.equal(await evaluate('document.querySelector("#pembelajaran .lesson-previous")?.textContent'),'Terakhir: Jilid 2 hal. 20 · Lancar','Last reading shown under the name');
    const jilidValue=()=>evaluate('document.querySelector("#pembelajaran .lesson-fields input[aria-label^=Jilid]").value');
    await click('#pembelajaran [role=radiogroup][aria-label^=Kehadiran] input[value=Hadir]');
    assert.equal(await evaluate('document.querySelector("#pembelajaran [role=radiogroup][aria-label^=Kehadiran] input:checked")?.value'),'Hadir','Attendance takes one tap');
    assert.equal(await jilidValue(),'2','Hadir starts Jilid from the last reading');
    await click('#pembelajaran [role=radiogroup][aria-label^=Kehadiran] input[value=Alpa]');
    assert.equal(await jilidValue(),'','An absent student does not keep the filled-in Jilid');
    await click('#pembelajaran [role=radiogroup][aria-label^=Kehadiran] input[value=Hadir]');
    assert.equal(await jilidValue(),'2','Hadir again restores the last Jilid');
    await fill('#pembelajaran .lesson-fields input[aria-label^=Jilid]','3');
    await fill('#pembelajaran input[type=number][aria-label]','12');
    assert.equal(await evaluate('document.querySelector("#pembelajaran select[aria-label^=Kelancaran]")'),null,'Kelancaran is a choice, not a select');
    await click('#pembelajaran [role=radiogroup][aria-label^=Kelancaran] input[value=Lancar]');
    // Headless Chrome sends no focus events for scripted focus, so the focus move is dispatched explicitly.
    const leaveRow=to=>evaluate(`document.querySelector("#pembelajaran [role=radiogroup][aria-label^=Kelancaran] input:checked").dispatchEvent(new FocusEvent("focusout",{bubbles:true,relatedTarget:document.querySelector(${JSON.stringify(to)})}))`);
    await leaveRow('#lesson-editor-title');
    assert.equal(await evaluate('document.querySelector("#pembelajaran .lesson-table tbody tr").classList.contains("compact")'),false,'A Hadir row without Adab is not complete yet');
    await click('#pembelajaran [role=radiogroup][aria-label^=Adab] input[value=Baik]');
    await leaveRow('#pembelajaran .lesson-note input');
    assert.equal(await evaluate('document.querySelector("#pembelajaran .lesson-table tbody tr").classList.contains("compact")'),false,'A row stays open while focus moves within it');
    await leaveRow('#lesson-editor-title');
    assert.equal(await evaluate('document.querySelector("#pembelajaran .lesson-table tbody tr").classList.contains("compact")'),true,'A complete Hadir row folds once focus leaves it');
    await click('nav a[href="#ringkasan"]');
    assert.equal(await evaluate('location.hash'),'#pembelajaran','Lesson draft retained');
    workspaceFixture.path='/api/lessons/lesson-1'; workspaceFixture.fail=true;
    await button('#pembelajaran','Simpan draf');
    await until(()=>evaluate('!!document.querySelector("#pembelajaran [role=alert]")'),'lesson save failure');
    assert.equal(await evaluate('document.querySelector("#pembelajaran .lesson-fields input[aria-label^=Jilid]").value'),'3','Lesson error retains input');
    workspaceFixture.fail=false;
    await button('#pembelajaran','Simpan draf');
    await until(()=>evaluate('document.querySelector("#pembelajaran .notice")?.textContent.includes("Draf tersimpan")'),'lesson saved');
    setAccept(true); await button('#pembelajaran','Kirim pertemuan'); setAccept(false);
    await until(()=>evaluate('document.querySelector("#pembelajaran .notice")?.textContent.includes("Pertemuan dikirim")'),'lesson submitted');
    assert.equal(await evaluate('document.querySelector("#pembelajaran fieldset").disabled'),true,'Submitted lesson read only');
    const sent=workspaceFixture.requests.filter(r=>r.path==='/api/lessons/lesson-1' && r.method==='PUT').at(-1).input;
    assert.deepEqual([sent.state,sent.entries[0].attendance,sent.entries[0].jilid,sent.entries[0].page,sent.entries[0].fluency,sent.entries[0].adab],['submitted','Hadir','3',12,'Lancar','Baik']);
    workspaceFixture.lessonPrevious=null;

    await navigate('#presensi-guru');
    if(role==='admin') await fill('#presensi-guru form select','g1','change');
    else {
      assert.match(await evaluate('document.querySelector(".access-heading p").textContent'),/melihat presensi dan jam amal Anda/);
      assert.equal(await evaluate('!!document.querySelector("#presensi-guru form select")'),false,'Guru cannot choose another teacher');
    }
    await fill('#presensi-guru form input','2026-12-01');
    // The chosen teacher and date load by themselves, for admin as for guru.
    await until(()=>workspaceFixture.requests.some(r=>r.path==='/api/teacher-attendance'&&/date=2026-12-01/.test(r.query)&&(role!=='admin'||/teacherId=g1/.test(r.query))),'attendance loads on change');
    const attendanceView=role==='guru'?'.teacher-record':'.teacher-checks';
    await until(()=>evaluate(`!!document.querySelector('${attendanceView}')`),'teacher attendance loaded');
    if(role==='admin') {
      assert.equal(await evaluate('document.querySelectorAll("#presensi-guru .teacher-checks select").length'),0,'Presensi checks are choices, not selects');
      assert.equal(await evaluate('document.querySelectorAll("#presensi-guru .check-choice[role=radiogroup]").length'),6,'Six labelled Ya / Tidak / Belum dicatat groups');
      // The month as the TPQ sheet, jam amal, and the recap of every guru.
      assert.deepEqual(await evaluate('[...document.querySelectorAll("#presensi-guru .teacher-month-totals dd")].map(d=>d.textContent)'),['1','1 hari','25,00%'],'Month totals: jam, kehadiran, percentage');
      assert.match(await evaluate('document.querySelector("#presensi-guru .teacher-month-table .week-total").textContent'),/Total jam pekan 1: 1\s*1$/,'Each pekan has its jam total');
      assert.deepEqual(await evaluate('[...document.querySelectorAll("#presensi-guru .work-schedule-table tfoot td")].map(d=>d.textContent)'),['3:15','6:30','26:00'],'Jam amal average, week and month');
      await until(()=>evaluate('!!document.querySelector("#presensi-guru .teacher-recap-table tbody th button")'),'guru recap');
      assert.match(await evaluate('document.querySelector("#presensi-guru .teacher-recap-table tbody tr").textContent'),/Guru Uji\s*25\s*12\s*48,00%\s*35\s*3:55\s*23:30\s*94:00/,'Recap row follows the sheets');
      assert.match(await evaluate('document.querySelector("#presensi-guru .teacher-month-access").textContent'),/Pengisian presensi \S+ \d{4} oleh guru\s*Ditutup[\s\S]*Buka pengisian \S+ \d{4}/,'Admin sees the month access status and the open button naming the month');
      assert.match(await evaluate('document.querySelector("#presensi-guru .teacher-access-status").textContent'),/Hari ini saja.*hanya pada hari itu.*Buka pengisian bulan/,'The top of Presensi Guru says whether guru may fill missed days');
      const recapLinks=await evaluate('[...document.querySelectorAll("#presensi-guru .teacher-recap .report-exports a")].map(a=>a.getAttribute("href"))');
      assert.match(recapLinks.join(' '),/^\/api\/teacher-attendance\/recap\?month=\d{4}-\d{2}&format=excel \/rekap-guru\?month=\d{4}-\d{2}$/,'Recap downloads Excel and prints');
      await button('#presensi-guru .work-schedule','Ubah jam amal');
      await fill('#work-schedule-1-arrival','15:30');
      await evaluate('document.querySelector("#presensi-guru .work-schedule-form").requestSubmit()');
      await until(()=>evaluate('document.querySelector("#work-schedule-feedback")?.getAttribute("role")==="alert"'),'jam amal half-filled day');
      assert.match(await evaluate('document.querySelector("#work-schedule-feedback").textContent'),/Selasa: isi jam datang dan pulang/);
      await evaluate('{const i=document.querySelectorAll("#presensi-guru .work-schedule-row")[1].querySelectorAll("input")[1];i.value="17:30";i.dispatchEvent(new Event("input",{bubbles:true}));}');
      await evaluate('document.querySelector("#presensi-guru .work-schedule-form").requestSubmit()');
      await until(()=>workspaceFixture.requests.some(r=>r.path==='/api/teacher-attendance/schedule'),'jam amal saved');
      assert.deepEqual(workspaceFixture.requests.filter(r=>r.path==='/api/teacher-attendance/schedule').at(-1).input.entries.map(e=>e.weekday),[1,2,6],'Jam amal sends only filled days');
    }
    await layout('presensi');
    if(role==='guru') {
      // Guru reads the saved record as text, never as disabled form controls.
      assert.equal(await evaluate('!!document.querySelector("#presensi-guru .teacher-checks, #presensi-guru .teacher-record select")'),false,'Guru attendance is read-only text');
      const shown=await evaluate('[...document.querySelectorAll(".teacher-record dd")].map(e=>e.textContent)');
      assert.deepEqual(shown.slice(0,8),['Ya','Ya','Tidak','Belum dicatat','Tidak','Tidak','15:00','16:30'],'Guru sees the saved values');
      assert.ok(shown[8]?.length,'Guru sees the saved note');
      assert.equal(await evaluate('!!document.querySelector("#teacher-history-import")'),false,'No teacher import');
      assert.match(workspaceFixture.requests.filter(r=>r.path==='/api/teacher-attendance').at(-1).query,/teacherId=ui-test/);
      assert.equal(await evaluate('document.querySelector("#presensi-guru").textContent.includes("Pilihan berubah")'),false,'Loaded attendance belongs to the current teacher');
      assert.equal(await evaluate('document.querySelector(".teacher-record h3").textContent'),'Kegiatan tercatat');
      // A date without a record shows the message only: no "Tidak" defaults that read like recorded absence.
      assert.equal(await evaluate('document.querySelector("#presensi-guru .presensi-help")?.open'),false,'Presensi notes fold behind Cara membaca kolom');
      workspaceFixture.teacherEmpty=true;
      await fill('#presensi-guru form input','2026-12-02');
      await until(()=>evaluate('document.querySelector("#presensi-guru").textContent.includes("Belum ada catatan pada tanggal ini")'),'empty date loaded');
      assert.equal(await evaluate('!!document.querySelector("#presensi-guru .teacher-record, #presensi-guru .teacher-checks")'),false,'No values shown for a date without a record');
      const hoursText=await evaluate('document.querySelector("#presensi-guru").textContent');
      assert.ok(hoursText.includes('Jam amal Anda belum diisi admin')&&!hoursText.includes('Estimasi empat minggu'),'Empty jam amal reads as a sentence, not dashes');
      assert.ok(hoursText.includes('Presensi hanya dapat diisi pada hari itu'),'Another day is read-only for a guru');
      workspaceFixture.teacherEmpty=false;
      // Today: the guru checks their own boxes like the sheet; the scheduled session is marked.
      workspaceFixture.teacherEditable=true; workspaceFixture.teacherEmpty=true;
      await fill('#presensi-guru form input','2026-12-03');
      await until(()=>evaluate('!!document.querySelector("#presensi-guru .teacher-self")'),'own presensi form');
      assert.deepEqual(await evaluate('[...document.querySelectorAll("#presensi-guru .self-check")].map(l=>l.textContent.trim())'),['H · Hadir','Sesi 1Terjadwal','Sesi 2','Sesi 3','EV · Evaluasi','TB · Tahsin'],'Six sheet boxes; Jadwal KBM session marked');
      assert.equal(await evaluate('!!document.querySelector("#presensi-guru .teacher-self input[type=time]")'),false,'Guru does not enter jam datang/pulang');
      await evaluate('[...document.querySelectorAll("#presensi-guru .self-check input")].slice(0,2).forEach(i=>i.click())');
      await click('#presensi-guru > .form-actions button');
      await until(()=>evaluate('document.querySelector("#presensi-guru .notice")?.textContent.includes("Presensi tersimpan")'),'own presensi saved');
      const own=workspaceFixture.requests.filter(r=>r.path==='/api/teacher-attendance'&&r.method==='PUT').at(-1).input;
      assert.deepEqual([own.teacherId,own.h,own.session1,own.session2],['ui-test',true,true,false],'Guru saves their own checked boxes');
      assert.equal(await evaluate('!!document.querySelector("#presensi-guru .danger-text")'),false,'Guru cannot delete presensi');
      workspaceFixture.teacherEditable=false; workspaceFixture.teacherEmpty=false;
    }
  }

  workspaceFixture.wali=role==='wali';
  resetRoleCard(role==='wali'?'approved':'draft');
  if(role==='guru') {
    await navigate('#kelas');
    const classId=await evaluate('document.querySelector("#laporan-kelas select").options[1]?.value');
    await evaluate("document.querySelector('a[href=\"#laporan-kelas\"][aria-label^=\"Laporan \"]').click()");
    await until(()=>evaluate('location.hash==="#laporan-kelas"'),'class row opens laporan');
    assert.equal(await evaluate('document.querySelector("#laporan-kelas select").value'),classId,'Class row preselects its class in Laporan');
  }
  await navigate('#rapor-semester');
  if(role==='wali') {
    await fill('#rapor-semester > label select','s1','change');
    // The latest approved rapor opens by itself; with only one, no second chooser is shown.
    await until(()=>evaluate('!!document.querySelector("#rapor-semester .rapor-document")'),'wali rapor opens automatically');
    assert.equal(await evaluate('document.querySelectorAll("#rapor-semester > label select").length'),1,'Single rapor needs no rapor chooser');
  } else {
    await evaluate("document.querySelector('#rapor-semester .report-back a')?.click()"); await until(()=>evaluate('!document.querySelector("#rapor-semester .report-class-list").hidden'),'class list shown');
    await until(()=>evaluate("!!document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]:not(:disabled)')"),'role card list');
  await evaluate("document.activeElement?.blur()"); await evaluate("document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]').click()"); await until(()=>evaluate("!!document.activeElement?.matches('#rapor-semester .annual-summary h3, #card-feedback')"),'card opened');
  }
  if(role!=='wali') await until(()=>evaluate('document.querySelectorAll(".score-list :is(input, dd)").length===16'),'role card details');
  await layout('rapor');
  if(role!=='wali') assert.equal(await evaluate(`(()=>{const e=document.querySelector('.score-list input'),s=getComputedStyle(e);return e.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)>=65})()`),true,'Score field leaves room for decimal values and spinner');
  if(role!=='wali') assert.equal(await evaluate(`(async()=>{const e=document.querySelector('.score-list input');e.setAttribute('aria-invalid','true');await new Promise(resolve=>setTimeout(resolve,200));const color=getComputedStyle(e).borderTopColor;e.removeAttribute('aria-invalid');await new Promise(resolve=>setTimeout(resolve,200));return color})()`),'rgb(161, 38, 34)','Invalid input border overrides normal control style');
  if(role!=='wali') assert.equal(await evaluate('document.querySelectorAll(".report-score-group").length'),3,'Report scores have three labelled groups');
  if(role!=='wali') assert.equal(await evaluate('document.querySelector(".report-score-group:last-child .report-adab-reference")?.textContent ?? ""'),'Acuan: adab baik 18 dari 20 pertemuan hadir semester ini.','Akhlak shows the semester adab tally as a reference');
  assert.equal(await evaluate('[...document.querySelectorAll(".score-list label>span, .score-read dt")].some(e=>/Materi pokok -|Materi penunjang -|Akhlak -/.test(e.textContent))'),false,'Component labels do not repeat group names');
  for(const width of [390,1366]) {
    await viewport(width,900);
    await evaluate('window.scrollTo(0,0)');
    assert.equal(await evaluate(`(()=>{const m=document.querySelector('.annual-summary .report-meta'),a=document.querySelector('.report-actions');return !a || m.getBoundingClientRect().bottom<=a.getBoundingClientRect().top})()`),true,'Report metadata is not covered by actions');
    if(role==='wali') { assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Wali rapor fits ${width}px`); await screenshot(`${role}-rapor-document-${width}.png`); continue; }
    await evaluate('document.querySelector(".score-list :is(input, dd)").scrollIntoView({block:"start"})');
    assert.equal(await evaluate(`(()=>{const e=document.querySelector('.score-list :is(input, dd)'),a=document.querySelector('.report-actions');const r=e.getBoundingClientRect();return !a || r.top>=a.getBoundingClientRect().bottom})()`),true,'Scrolled score field remains below sticky actions');
    await screenshot(`${role}-rapor-toolbar-${width}.png`);
  }
  if(role!=='wali') {
    await viewport(390,400);
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".report-actions")).position'),'static','Short viewport keeps action bar in normal flow');
    await viewport(1366,900);
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".report-actions")).position'),'sticky','Report actions remain reachable in tall viewport');
  }

  if(role==='wali') {
    // A finished rapor reads as a document: no form controls, average and grade before the scores.
    assert.equal(await evaluate('document.querySelectorAll("#rapor-semester .annual-summary :is(input, textarea, select, fieldset)").length'),0,'Wali report read only');
    // The approved rapor reads in the TPQ format (Evaluasi Hasil Belajar).
    const doc = await evaluate('document.querySelector("#rapor-semester .rapor-document")?.innerText ?? ""');
    assert.match(doc,/EVALUASI HASIL BELAJAR/i,'Wali sees the TPQ rapor title');
    assert.match(doc,/Semester Ganjil Tahun Ajaran 2026\/2027/i,'Semester named Ganjil');
    assert.match(await evaluate('document.querySelector(".rapor-table td.num").textContent'),/^\d+(,\d+)?$/,'Score has no trailing decimals');
    assert.match(await evaluate('Array.from(document.querySelectorAll(".rapor-table .result td")).map(e=>e.textContent).join("|")'),/^\d+(,\d+)?\|\d+,\d\|[A-D]$/,'Total, average with one decimal and grade');
    // A wali never sees "Rata-rata kelas": the Predikat cell spans that column.
    assert.doesNotMatch(doc,/Rata-rata kelas/i,'Wali sees no class average');
    assert.equal(await evaluate('document.querySelector(".rapor-table tbody tr:nth-child(2) td:last-child").colSpan'),2,'Predikat spans the average column');
    assert.match(doc,/Sakit\s+2 Hari[\s\S]*Alpa\s+1 Hari/,'Absences in days, Alpa named');
    assert.match(doc,/Terus berlatih membaca\./,'Advice shown');
    assert.match(doc,/Bantul, 1 Desember 2026/,'Place and approval date');
    assert.match(doc,/Mudir\s+[\s\S]*Mudir Uji[\s\S]*Wali Kelas Uji/,'Mudir and wali kelas names');
    assert.equal(await evaluate('document.querySelectorAll("#rapor-semester .report-notes, #rapor-semester .report-score-groups").length'),0,'Old score list is replaced by the document');
    assert.equal(await evaluate('document.querySelectorAll("#rapor-semester .annual-summary button").length'),0,'Wali has no mutation actions');
  } else {
    await fill('.score-list input','87');
    workspaceFixture.path='/api/report-cards/card-1'; workspaceFixture.fail=true;
    await button('#rapor-semester .annual-summary','Simpan draf');
    await until(()=>evaluate('!!document.querySelector("#rapor-semester [role=alert]")'),'role card error');
    assert.equal(await evaluate('document.querySelector(".score-list input").value'),'87','Role error retains score');
    workspaceFixture.fail=false;
    await button('#rapor-semester .annual-summary','Simpan draf');
    await until(()=>evaluate('document.querySelector("#card-feedback")?.textContent.includes("Draf rapor tersimpan")'),'role card retry');
    // "Ajukan rapor" saves unsaved edits first, like "Kirim pertemuan".
    await fill('#rapor-semester .score-list input','87');
    assert.equal(await evaluate('[...document.querySelectorAll("#rapor-semester .annual-summary button")].find(e=>e.textContent.trim()==="Ajukan rapor").disabled'),false,'Submit stays available with unsaved edits');
    const putsBefore=workspaceFixture.requests.filter(r=>r.method==='PUT'&&r.path.startsWith('/api/report-cards/')).length;
    setAccept(true); await button('#rapor-semester .annual-summary','Ajukan rapor'); setAccept(false);
    await until(()=>evaluate('document.querySelector(".annual-summary .workspace-status")?.textContent==="Diajukan"'),'card submitted');
    assert.equal(workspaceFixture.requests.filter(r=>r.method==='PUT'&&r.path.startsWith('/api/report-cards/')).length,putsBefore+1,'Submit saved the pending edit first');
    assert.equal(await evaluate('document.querySelector("#rapor-semester .score-read dd")?.textContent'),'87','Submitted card shows the saved score');
    if(role==='admin') {
      assert.equal(await evaluate('!!document.querySelector("#card-return-reason")'),false,'Return reason is hidden until Kembalikan is chosen');
      await button('#rapor-semester .annual-summary','Kembalikan');
      await until(()=>evaluate('document.activeElement?.id==="card-return-reason"'),'return reason focused');
      assert.equal(await evaluate('document.querySelector("#card-return-hint").textContent'),'Isi alasan untuk mengaktifkan tombol Kembalikan.','Disabled return explains itself');
      await fill('#rapor-semester .annual-summary > label textarea','Periksa kembali nilai');
      assert.ok((await evaluate('document.querySelector("#card-return-hint").textContent')).includes('ditampilkan kepada guru'),'Hint changes once a reason is typed');
      assert.equal(await evaluate('document.querySelector("#rapor-semester .report-actions-id span")'),null,'Submitted bar shows the name only; the summary shows the grade');
      await evaluate("document.querySelector('#rapor-semester .report-back a')?.click()");
      await until(()=>evaluate('!!document.querySelector(".confirmation-dialog[open]")===false'),'close cancelled');
      assert.equal(await evaluate('document.querySelector("#rapor-semester .report-class-list").hidden'),true,'Cancelled close keeps the card open');
      assert.equal(await evaluate('document.querySelector("#rapor-semester .annual-summary > label textarea").value'),'Periksa kembali nilai','Cancel preserves return reason');
      setAccept(true); await evaluate("document.querySelector('#rapor-semester .report-back a')?.click()"); await until(()=>evaluate('!document.querySelector("#rapor-semester .report-class-list").hidden'),'class list shown'); setAccept(false);
      assert.equal(await evaluate('document.activeElement?.id'),'report-class-title','Closing the card returns focus to the class list');
      await navigate('#ringkasan'); // No invisible reason may keep blocking navigation.
      await navigate('#rapor-semester');
      await until(()=>evaluate("!!document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]:not(:disabled)')"),'submitted card listed');
  await evaluate("document.activeElement?.blur()"); await evaluate("document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]').click()"); await until(()=>evaluate("!!document.activeElement?.matches('#rapor-semester .annual-summary h3, #card-feedback')"),'card opened');
      await until(()=>evaluate('!!document.querySelector("#card-return-open")'),'submitted report reopened');
      assert.equal(await evaluate('!!document.querySelector("#card-return-reason")'),false,'Confirmed switch clears and closes the reason');
      await button('#rapor-semester .annual-summary','Kembalikan');
      await until(()=>evaluate('!!document.querySelector("#card-return-reason")'),'reason reopened');
      assert.equal(await evaluate('[...document.querySelectorAll("#rapor-semester .annual-summary button")].some(e=>e.textContent.trim()==="Sahkan rapor")'),false,'Approve is not offered beside an open return');
      await button('#rapor-semester .annual-summary','Batal');
      await until(()=>evaluate('document.activeElement?.id==="card-return-open"'),'cancel returns focus');
      await button('#rapor-semester .annual-summary','Kembalikan');
      await until(()=>evaluate('!!document.querySelector("#card-return-reason")'),'reason open again');
      assert.equal(await evaluate('document.querySelector("#card-return-reason").value'),'','Reopened reason starts empty');
      await fill('#rapor-semester .annual-summary > label textarea','Periksa kembali nilai');
      workspaceFixture.path='/api/report-cards/card-1/action'; workspaceFixture.calls=0;
      let releaseReturn; workspaceFixture.gate=new Promise(resolve=>releaseReturn=resolve);
      setAccept(true); await button('#rapor-semester .annual-summary','Kembalikan rapor'); setAccept(false);
      await until(()=>workspaceFixture.calls===1,'return request pending');
      assert.equal(await evaluate('document.querySelector("#rapor-semester .annual-summary > label textarea").matches(":disabled")'),true,'Return reason locked pending');
      releaseReturn(); workspaceFixture.gate=null;

      await until(()=>evaluate('document.querySelector(".annual-summary .workspace-status")?.textContent==="Dikembalikan"'),'card returned');
      setAccept(true); await button('#rapor-semester .annual-summary','Ajukan rapor'); setAccept(false);
      await until(()=>evaluate('document.querySelector(".annual-summary .workspace-status")?.textContent==="Diajukan"'),'card resubmitted');
      setAccept(true); await button('#rapor-semester .annual-summary','Sahkan rapor');
      await until(()=>evaluate('document.querySelector(".annual-summary .workspace-status")?.textContent==="Disahkan"'),'card approved'); setAccept(false);
    } else {
      assert.equal(await evaluate('Array.from(document.querySelectorAll("#rapor-semester .annual-summary button")).some(e=>/Sahkan|Kembalikan/.test(e.textContent))'),false,'Guru cannot approve');
      setCardState('approved');
      await evaluate("document.querySelector('#rapor-semester .report-back a')?.click()"); await until(()=>evaluate('!document.querySelector("#rapor-semester .report-class-list").hidden'),'class list shown');
      await until(()=>evaluate("!!document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]:not(:disabled)')"),'approved card listed');
  await evaluate("document.activeElement?.blur()"); await evaluate("document.querySelector('.report-students button[aria-label^=\"Buka rapor\"]').click()"); await until(()=>evaluate("!!document.activeElement?.matches('#rapor-semester .annual-summary h3, #card-feedback')"),'card opened');
      await until(()=>evaluate('!!document.querySelector("#rapor-semester a[href*=rapor]")'),'approved teacher report');
    }
  }
  if(role==='admin') {
    const approvedScores=structuredClone(reportFixture().scores);
    setAccept(true); await button('#rapor-semester .annual-summary','Buat revisi'); setAccept(false);
    await until(()=>evaluate('document.querySelector(".annual-summary .workspace-status")?.textContent==="Draf"'),'revision draft');
    await until(()=>evaluate('document.querySelector("#rapor-semester fieldset")?.disabled===false'),'revision fields ready');
    await fill('.score-list input','92'); await button('#rapor-semester .annual-summary','Simpan draf');
    await until(()=>evaluate('document.querySelector("#card-feedback")?.textContent.includes("Draf rapor tersimpan")'),'revision saved');
    assert.deepEqual(reportFixture().scores,approvedScores,'Approved snapshot preserved in fixture');
    await evaluate('document.querySelector(".report-history button").click()');
    await until(()=>evaluate('!!document.querySelector("#rapor-semester a[href*=rapor]")'),'original approved report');
    assert.equal(await evaluate('document.querySelector(".score-read dd").textContent'),'87','Original score remains visible');
  }
  assert.equal(await evaluate('document.querySelectorAll(".report-history tbody tr").length'),1,'History has one approved row for the semester despite draft revisions');
  assert.equal(await evaluate('!!document.querySelector(".report-history svg")'),false,'A single semester shows no trend chart');
  await print('#rapor-semester a[href^="/rapor/"]','#rapor-semester','cetak-rapor');
  await navigate('#santri-terakses');
  await until(()=>evaluate('!!document.querySelector(\'#santri-terakses button[aria-label^="Lihat riwayat"]\')'),'student list loaded');
  const listed=await evaluate('document.querySelectorAll(\'#santri-terakses button[aria-label^="Lihat riwayat"]\').length');
  assert.equal(await evaluate('!!document.querySelector("#santri-terakses .records-toolbar")'),role==='admin'||listed>1,`${role} filters only when there is a list to narrow`);
  await click('#santri-terakses button[aria-label^="Lihat riwayat"]');
  await until(()=>evaluate('!!document.querySelector("#student-history table")'),'student history loaded');
  await until(()=>evaluate(`!!document.querySelector('#student-history a[href*="format=csv"]')`),'history export actions ready');
  await layout('riwayat');
  // The same panel shows biodata: guardians read a limited set and cannot edit.
  await click('#student-tab-biodata');
  await until(()=>evaluate('!!document.querySelector("#student-biodata dl")'),'biodata panel');
  assert.equal(await evaluate('document.querySelector("#student-history").hidden'),true,'Tabs show one panel at a time');
  assert.equal(await evaluate('[...document.querySelectorAll("#student-biodata button")].some(b=>b.textContent.includes("Ubah biodata"))'),role!=='wali',`${role} biodata edit action`);
  assert.equal(await evaluate('document.querySelectorAll("#student-biodata dt").length'),role==='wali'?5:18,`${role} biodata fields`);
  await click('#student-tab-riwayat');
  for(const format of ['csv','excel']) { const selector=`#student-history a[href*="format=${format}"]`; const href=await evaluate(`document.querySelector(${JSON.stringify(selector)}).href`); const q=new URL(href).searchParams; assert.deepEqual([q.get('studentId'),q.get('period'),q.get('format')],['s1','Semua',format]); await download(selector,format); }
  await print('#student-history a[href^="/perkembangan/"]','#santri-terakses','cetak-perkembangan');
  if(role!=='wali') {
    await navigate('#laporan-kelas');
    await fill('#laporan-kelas select','class-1','change'); await fill('#laporan-kelas input','2026-12-01');
    await evaluate('document.querySelector("#laporan-kelas form").requestSubmit()');
    await until(()=>evaluate(`!!document.querySelector('#laporan-kelas a[href^="/laporan-kelas"]')?.getAttribute('href').includes('date=2026-12-01')`),'class report loaded for chosen date');
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#laporan-kelas .report-metrics dt")].map(e=>e.textContent)'),['Pertemuan terkirim','Kehadiran','Kelancaran','Adab baik'],'Laporan leads with the dashboard metrics and the adab share');
    assert.equal(await evaluate('!!document.querySelector("#laporan-kelas .report-stats")'),false,'No eight equal tiles');
    for(const path of ['/api/reports/export','/api/reports/excel']) { const selector=`#laporan-kelas a[href^="${path}"]`; const href=await evaluate(`document.querySelector(${JSON.stringify(selector)}).href`); const query=new URL(href).searchParams; assert.deepEqual([query.get('classId'),query.get('date'),query.get('period')],['class-1','2026-12-01','Bulanan']); await download(selector,path.endsWith('excel')?'excel':'csv'); }
    await print('#laporan-kelas a[href^="/laporan-kelas"]','#laporan-kelas','cetak-kelas');
  }
  await navigate('#kata-sandi');
  for(const name of ['currentPassword','newPassword','confirmation']) await fill(`#password-change [name=${name}]`,'synthetic-password-123');
  await click('nav a[href="#ringkasan"]');
  assert.equal(await evaluate('location.hash'),'#kata-sandi','Password draft guard');
  workspaceFixture.path='/api/me/password'; workspaceFixture.calls=0;
  let releasePassword; workspaceFixture.gate=new Promise(resolve=>releasePassword=resolve);
  await evaluate('document.querySelector("#password-change").requestSubmit()');
  await until(()=>workspaceFixture.calls===1,'password request pending');
  assert.equal(await evaluate('[...document.querySelectorAll("#password-change input")].every(e=>e.matches(":disabled"))'),true,'Own-password fields locked pending');
  assert.equal(await evaluate('!!document.querySelector("#feedback-password-change").closest("fieldset:disabled")'),false,'Feedback remains accessible');
  releasePassword(); workspaceFixture.gate=null;
  await until(()=>evaluate('document.querySelector("#feedback-password-change")?.textContent.includes("Kata sandi diubah")'),'own password success');
  await navigate('#ringkasan');
  workspaceFixture.path=''; workspaceFixture.fail=false;
}
