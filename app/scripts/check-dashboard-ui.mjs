// Browser regression check using installed Chrome and Node's built-in CDP transport.
// Run with DASHBOARD_TEST_URL=http://127.0.0.1:5174 and CHROME_PATH if needed.
import assert from 'node:assert/strict';
import { checkDiscard } from './discard-ui-scenarios.mjs';
import { startChrome, stopChrome } from './chrome-startup.mjs';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { checkFeedback } from './feedback-ui-scenarios.mjs';
import { checkHeader } from './header-ui-scenarios.mjs';
import { checkRoleFlows, checkMatrixSync, checkAdminForms, printResponse, exportResponse } from './role-ui-scenarios.mjs';
import { workspaceResponse, checkWorkspaceDetails, setCardState, workspaceFixture, reportFixture } from './workspace-ui-scenarios.mjs';

const origin = process.env.DASHBOARD_TEST_URL || 'http://127.0.0.1:5174';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(origin).hostname), 'Use a local test server.');
const output = resolve(process.env.DASHBOARD_TEST_OUTPUT || '../.impeccable/dashboard');
await mkdir(output, { recursive: true });
const pause = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, description) {
  for (let n = 0; n < 100; n++) { if (await fn()) return; await pause(100); }
  throw Error(`Timed out: ${description}`);
}
let socket, chrome;
try {
  let port;
  ({ chrome, port } = await startChrome());
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, { resolve, reject, method });
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
  const downloads = new Map();
  let role = 'admin', initialFailure = false, dashboardFailure = false, populated = false, holdResponse = null, noScores = false;
  let dashboardRequests = 0, lastQuery, dialogs = 0, acceptNavigation = false;
  const taskDates = [], lessonCreates = [], monitorDates = [];
  const localToday = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());
  let reportFailure = false;
  let autoConfirm=true, handlingConfirmation=Promise.resolve();
  const failures = [], browserErrors = [];
  const className = 'Kelas Al Quran tingkat lanjutan dengan nama yang panjang untuk pemeriksaan tampilan';
  const classes = () => populated ? [{ id: 'class-1', name: className, active: true }] : [];
  const summary = offset => ({ sessions: populated ? 4 : 0, records: populated ? 10 : 0, hadir: populated && !noScores ? 8 : 0, izin: populated ? 1 : 0, sakit: populated ? 1 : 0, alpa: populated && noScores ? 8 : 0, lancar: populated && !noScores ? 6 : 0,
    attendancePercent: populated ? noScores ? 0 : 80 : null, fluencyPercent: populated && !noScores ? 75 : null, offset,
    trend: Array.from({ length: 5 }, (_, i) => ({ week: i+1, records: populated && i===0 ? 10 : 0, attendancePercent: populated && i===0 ? 80 : null, fluencyPercent: populated && i===0 ? 75 : null })),
    classes: populated ? [{ id: 'class-1', name: className, records: 10, hadir: 8, lancar: 6, attendancePercent: 80, fluencyPercent: 75 }] : [], hasMore: populated && offset === 0 });
  socket.onmessage = async ({ data }) => {
    const event = JSON.parse(data);
    if (event.id) {
      const task = pending.get(event.id); pending.delete(event.id);
      if (event.error) task?.reject(Error(event.error.message)); else task?.resolve(event.result);
    } else if (event.method === 'Runtime.bindingCalled' && event.params.name==='__confirmationOpened') {
      dialogs++;
      if(autoConfirm) handlingConfirmation=(async()=>{
        await send('Runtime.evaluate',{expression:`document.querySelector('.confirmation-dialog [data-${acceptNavigation?'confirm':'cancel'}]').click()`});
        await pause(30);
      })();
    } else if (event.method === 'Browser.downloadWillBegin') downloads.set(event.params.guid,{...event.params,state:'pending'});
    else if (event.method === 'Browser.downloadProgress') Object.assign(downloads.get(event.params.guid)??{},event.params);
    else if (event.method === 'Page.javascriptDialogOpening') {
      dialogs++;
      await send('Page.handleJavaScriptDialog', { accept: acceptNavigation });
    } else if (event.method === 'Runtime.exceptionThrown') browserErrors.push(event.params.exceptionDetails.text);
    else if (event.method === 'Fetch.requestPaused') {
      const { requestId, request } = event.params;
      try {
        const url = new URL(request.url);
        let body = [], status = 200;
        const exported=await exportResponse(request);
        if(exported) { await send('Fetch.fulfillRequest',{requestId,...exported}); return; }
        const workspace = printResponse(request) ?? await workspaceResponse(request);
        if (workspace) { body=workspace.body; status=workspace.status; }
        else if (url.pathname.startsWith('/akses')) body = { type: 'data', nodes: [null, { type: 'data', data: [{ id: 1, name: 2, role: 3, mudirName: 4 }, 'ui-test', `Pengguna Uji ${role}`, role, 'Widodo S.E.I., M.E'], uses: {} }] };
        else if (url.pathname === '/api/auth/sign-in/email' || url.pathname === '/api/auth/sign-out') body = {};
        else if (url.pathname === '/api/dashboard') {
          dashboardRequests++; lastQuery = url.searchParams;
          await holdResponse;
          status = dashboardFailure ? 503 : 200;
          body = summary(Number(url.searchParams.get('offset')));
        } else if (url.pathname === '/api/classes') { body = classes(); status = initialFailure ? 503 : 200; }
        else if (url.pathname === '/api/cohorts') body = [];
        else if (url.pathname === '/api/classes/class-1/roster') body = { class: { id: 'class-1', name: className, active: true, jilid: '5', cohortId: null, cohortName: null, teachers: ['Guru Uji'] },
          students: [{ id: 's1', nis: 'TEST-1', nisTemporary: false, name: 'Santri Uji', active: true, inactiveReason: null, inactiveOn: null, classId: 'class-1', className, gender: 'L', fatherName: 'Ayah Uji' }] };
        else if (url.pathname === '/api/dashboard/tasks') {
          taskDates.push(url.searchParams.get('date'));
          body = { date: url.searchParams.get('date'), scheduled: populated, uniform: populated ? 'Batik Abu' : null, hasMoreClasses: false,
            today: populated ? [{ id: 'class-1', name: className, draftId: null, recorded: 0, total: 0, submitted: 0,
              schedule: [{ startsAt: '15:30', endsAt: '16:40', session: 1, place: 'Masjid Al-Makmur', teacherName: 'Guru Uji', teacherGender: 'P' }] }] : [],
            pending: role === 'admin' && populated ? [{ classId: 'class-1', className, periodId: 'period-1', schoolYear: '2026/2027', semester: 1, count: 2 }] : [] };
        }
        else if (url.pathname === '/api/dashboard/monitoring') {
          const date = url.searchParams.get('date'); monitorDates.push(date);
          const back = n => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() - n); return d.toLocaleDateString('en-CA'); };
          body = { date, period: { id: 'period-1', startsOn: '2026-07-01', endsOn: '2099-12-31' }, students: { hadir: 8, izin: 1, sakit: 0, alpa: 1 },
            classes: { 'class-1': { hadir: 8, total: 10 } }, absent: [{ studentId: 's1', name: 'Santri Uji', className }],
            streaks: [{ studentId: 's1', name: 'Santri Uji', className, count: 4, since: back(10) }],
            teachers: [{ id: 'g1', name: 'Guru Uji', gender: 'P', sessions: [1], classes: [className], record: { h: true, session1: true, session2: null, session3: null, ev: false, tb: false } },
              { id: 'g2', name: 'Guru Pengganti', gender: 'L', sessions: [], classes: [], record: null }],
            backlog: [...[1, 2, 3, 4, 5, 6, 7].map(n => ({ date: back(n), classId: 'class-1', className, teachers: ['Guru Uji'], draft: n === 1 })), ...[1, 2, 3, 4, 5, 6].map(n => ({ date: back(1), classId: `class-x${n}`, className: `Kelas X${n}`, teachers: [], draft: n === 6 }))], backlogMore: false };
        }
        else if (url.pathname === '/api/lessons' && request.method === 'POST') {
          const input = JSON.parse(request.postData); lessonCreates.push(input);
          body = { id:'lesson-1', classId:input.classId, date:input.date, number:input.number, state:'draft', version:1, entries:[{studentId:'s1',name:'Santri Uji',nis:'TEST',attendance:null,jilid:null,page:null,fluency:null,note:null}] };
        }
        else if (url.pathname === '/api/lessons') body = [{ id:'lesson-1', date:'2026-12-02', number:1, state:'draft' }];
        else if (url.pathname === '/api/lessons/lesson-1') body = { id:'lesson-1', classId:'class-1', date:'2026-12-02', number:1, state: request.method==='PUT' ? JSON.parse(request.postData).state : 'draft', version:1, entries: request.method==='PUT' ? JSON.parse(request.postData).entries.map(e=>({...e,name:'Santri Uji',nis:'TEST'})) : [{studentId:'s1',name:'Santri Uji',nis:'TEST',attendance:null,jilid:null,page:null,fluency:null,note:null,previous:workspaceFixture.lessonPrevious ?? null}] };
        else if (url.pathname === '/api/students') body = (list => workspaceFixture.singleStudent ? list.slice(0,1) : list)(populated ? [{ id: 's1', nis: 'TEST-1', nisTemporary: true, name: 'Santri Uji', active: true, inactiveReason: null, inactiveOn: null, classId: 'class-0', className }, { id: 's2', nis: 'TEMP-2', nisTemporary: !workspaceFixture.regularSecond, name: 'Santri Nonaktif', active: false, inactiveReason: 'keluar', inactiveOn: '2026-03-01', classId: null, className: null }] : []);
        else if (/^\/api\/students\/[^/]+\/profile$/.test(url.pathname)) body = { studentId: url.pathname.split('/')[3], version: 0, canEdit: role !== 'wali', photo: null, values: role === 'wali' ? { nickname: 'Uji', gender: 'P', birthPlace: null, birthDate: '2017-07-10', acceptedOn: null } : { nickname: 'Uji', gender: 'P', birthPlace: null, birthDate: '2017-07-10', childOrder: null, siblingCount: null, aspiration: null, address: null, acceptedOn: null, initialJilid: null, schoolName: null, schoolLevel: null, schoolGrade: null, fatherName: null, fatherJob: null, motherName: null, motherJob: null, parentPhone: null } };
        else if (url.pathname === '/api/teachers') body = [{ id: 'g1', name: 'Guru Uji', email: 'guru.uji@example.test', enabled: true, gender: 'P', phone: '0812 0000 0000', classes: [{ id: 'class-1', name: className, active: true, cohortName: null }] }];
        else if (/^\/api\/teachers\/[^/]+\/profile$/.test(url.pathname)) body = { teacherId: url.pathname.split('/')[3], name: 'Guru Uji', email: 'guru.uji@example.test', version: 0, values: { gender: 'P', birthPlace: null, birthDate: null, phone: '0812 0000 0000', address: null, education: null, startedOn: null }, classes: [{ id: 'class-1', name: className, active: true, cohortName: null }] };
        else if (/^\/api\/teachers\/[^/]+\/history$/.test(url.pathname)) body = [];
        else if (url.pathname === '/api/mudir') body = [{ id: 'm2', name: 'Widodo S.E.I., M.E', phone: '6285227683832', startsOn: '2024-06-10', endsOn: null, gender: 'L', birthPlace: 'Purworejo', birthDate: '1975-04-12', address: null, education: 'S2 Ekonomi Syariah' }, { id: 'm1', name: 'Mudir Lama', phone: null, startsOn: '2020-07-01', endsOn: '2024-06-09' }];
        else if (url.pathname === '/api/institution') body = { place: 'Yogyakarta' };
        else if (url.pathname === '/api/dashboard/standings') body = role !== 'guru' || !populated ? [] : [{ classId: 'class-1', className, month: '2026-12', minMeetings: 4, ranked: 4, unranked: 1,
          top: [{ studentId: 's1', name: 'Santri Uji', meetings: 8, attendancePercent: 100, fluencyPercent: 88, adabPercent: 100, score: 96 }, { studentId: 's2', name: 'Santri Kedua', meetings: 8, attendancePercent: 88, fluencyPercent: 75, adabPercent: 100, score: 88 }, { studentId: 's3', name: 'Santri Ketiga', meetings: 6, attendancePercent: 83, fluencyPercent: 60, adabPercent: 80, score: 74 }],
          bottom: [{ studentId: 's4', name: 'Santri Keempat', meetings: 5, attendancePercent: 60, fluencyPercent: null, adabPercent: 67, score: 64 }] }];
        else if (url.pathname === '/api/schedule') body = { period: { id: 'period-1', schoolYear: '2026/2027', semester: 1, startsOn: '2026-07-01', endsOn: '2099-12-31' }, editable: role === 'admin',
          slots: populated ? [{ id: 'slot-1', weekday: 1, startsAt: '15:30', endsAt: '16:40', session: 1, classId: 'class-1', className, classActive: true, cohortId: 'h1', cohortName: 'Angkatan 4', cohortColor: 'biru', teacherId: 'g1', teacherName: 'Guru Uji', teacherGender: 'P', activity: null, place: 'Masjid Al-Makmur', mine: role === 'guru', teacherClash: role === 'admin', studentNames: role === 'wali' ? ['Santri Uji'] : null },
            { id: 'slot-2', weekday: 1, startsAt: '16:40', endsAt: '17:00', session: null, classId: null, className: null, classActive: null, cohortId: null, cohortName: null, cohortColor: null, teacherId: null, teacherName: null, teacherGender: null, activity: 'Istirahat', place: null, mine: false }] : [],
          uniforms: populated && role !== 'wali' ? [{ weekday: 1, uniform: 'Batik Abu' }] : [] };
        else if (url.pathname === '/api/accounts') body = [{ id: 'g1', name: 'Guru Uji', email: 'guru.uji@example.test', role: 'guru', enabled: true }, { id: 'w1', name: 'Wali Uji', email: 'wali.uji@example.test', role: 'wali', enabled: true }];
        else if (url.pathname === '/api/reports') {
          status = reportFailure ? 503 : 200;
          body = { classId: url.searchParams.get('classId'), date: url.searchParams.get('date'), period: url.searchParams.get('period'), offset: 0, limit: 50, summary: { sessions: 1, students: 1, records: 1, hadir: 1, izin: 0, sakit: 0, alpa: 0, attendancePercent: 100, fluencyPercent: 100 }, items: [{date:'2026-12-01',number:1,name:'Santri Uji',nis:'TEST-1',attendance:'Hadir',jilid:'3',page:12,fluency:'Lancar'}] };
        }
        else if (url.pathname === '/api/audit') body = { offset: 0, limit: 50, hasMore: false, items: [] };
        else if (url.pathname === '/api/progress' && workspaceFixture.progressFailure) { status = 503; body = { message: 'Riwayat sedang tidak tersedia.' }; }
        else if (url.pathname === '/api/progress') body = !workspaceFixture.roleFlows ? [] : [{id:'lesson-1',date:'2026-12-01',number:1,className,attendance:'Hadir',jilid:'3',page:12,fluency:'Lancar',adab:'Baik',note:'Catatan uji',teacherName:'Guru Uji',teacherGender:'P'}];
        else if (['/api/me/password','/api/students/s1','/api/students/s1/transfer','/api/periods/period-1'].includes(url.pathname)) body = {};
        else if (!['/api/periods','/api/access-links','/api/lessons'].includes(url.pathname)) failures.push(`Unexpected API: ${url.pathname}`);
        await send('Fetch.fulfillRequest', { requestId, responseCode: status, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)+'\n').toString('base64') });
      } catch (error) { failures.push(error.message); }
    }
  };
  socket.onclose = () => { for (const task of pending.values()) task.method === 'Browser.close' ? task.resolve() : task.reject(Error('Chrome closed')); pending.clear(); };
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    await handlingConfirmation;
    return result.result.value;
  };
  const viewport = (width,height) => send('Emulation.setDeviceMetricsOverride', { width,height,deviceScaleFactor:1,mobile:false });
  const contrastResults = [];
  async function checkContrast(selector, property = 'color', minimum = 4.5) {
    const colors = await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)}),s=getComputedStyle(el);let p=${property === 'outlineColor' ? 'el.parentElement' : 'el'};const layers=[];while(p){layers.push(getComputedStyle(p).backgroundColor);p=p.parentElement;}let bg=[255,255,255];for(const layer of layers.reverse()){const c=layer.match(/[\\d.]+/g).map(Number),alpha=c[3]??1;bg=bg.map((v,i)=>c[i]*alpha+v*(1-alpha));}return [s[${JSON.stringify(property)}],'rgb('+bg.map(Math.round).join(',')+')']})()`);
    const luminance = color => color.match(/\d+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const a=luminance(colors[0]), b=luminance(colors[1]), ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    contrastResults.push({selector,property,ratio,minimum});
    assert.ok(ratio>=minimum,`${selector} ${property} contrast ${ratio.toFixed(2)}`);
  }
  const screenshot = async name => {
    await evaluate('window.scrollTo(0,0)');
    const { cssContentSize } = await send('Page.getLayoutMetrics');
    const shot = await send('Page.captureScreenshot', { format:'png', captureBeyondViewport:true, clip:{x:0,y:0,width:cssContentSize.width,height:cssContentSize.height,scale:1} });
    await writeFile(join(output,name),Buffer.from(shot.data,'base64'));
  };
  const key = async (key,code=key,modifiers=0) => {
    const windowsVirtualKeyCode = { Tab:9, Escape:27, Enter:13 }[key];
    await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,modifiers,windowsVirtualKeyCode,text:key==='Enter'?'\r':undefined});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,modifiers,windowsVirtualKeyCode});
  };
  const downloadPath=join(output,'downloads'); await mkdir(downloadPath,{recursive:true});
  await send('Browser.setDownloadBehavior',{behavior:'allowAndName',downloadPath,eventsEnabled:true});
  const download=async(selector,format)=>{
    const before=new Set(downloads.keys());
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
    await until(()=>[...downloads.values()].some(item=>!before.has(item.guid)&&item.state==='completed'),'download completed');
    const item=[...downloads.values()].find(item=>!before.has(item.guid));
    assert.ok(item.suggestedFilename.endsWith(format==='excel'?'.xlsx':'.csv'));
    const bytes=await readFile(join(downloadPath,item.guid));
    if(format==='excel') assert.equal(bytes.subarray(0,2).toString(),'PK','XLSX downloaded');
    else assert.match(bytes.toString(),/Santri Uji/,'CSV downloaded');
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Runtime.addBinding',{name:'__confirmationOpened'});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`document.addEventListener('DOMContentLoaded',()=>{
    new MutationObserver(records=>{for(const r of records)if(r.type==='attributes' && r.attributeName==='open' && r.target.matches('.confirmation-dialog[open]'))window.__confirmationOpened('open');}).observe(document,{subtree:true,attributes:true,attributeFilter:['open']});
  });`});
  await send('Fetch.enable',{patterns:[{urlPattern:`${origin}/api/*`},{urlPattern:`${origin}/akses*`},{urlPattern:`${origin}/rapor/*/__data.json*`},{urlPattern:`${origin}/perkembangan/*/__data.json*`},{urlPattern:`${origin}/laporan-kelas/__data.json*`}]});
  async function login() {
    await send('Page.navigate',{url:`${origin}/login`});
    await until(()=>evaluate('!!document.querySelector(".login-submit") && !document.querySelector(".login-submit").disabled'),'login ready');
    await evaluate(`document.querySelector('#email').value='test@example.test';document.querySelector('#email').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#password').value='synthetic-password';document.querySelector('#password').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('form').requestSubmit()`);
    await until(()=>evaluate('!!document.querySelector(".access-shell") && !document.querySelector(".dashboard-loading")'),'dashboard ready');
    await evaluate('document.querySelector(".rji-brand-mark").decode()');
    assert.equal(await evaluate('document.querySelector(".rji-brand-mark").naturalWidth'),98,'Official sidebar mark loads for each role');
  }
  const submit = () => evaluate('document.querySelector(".dashboard-filters").requestSubmit()');
  const waitResults = () => until(()=>evaluate('!!document.querySelector(".dashboard-result") && document.querySelector(".dashboard-result").getAttribute("aria-busy")==="false"'),'results ready');
  await viewport(1920,1080);
  initialFailure = true; await login();
  assert.equal(await evaluate('!!document.querySelector(".access-overview")'),false,'Failure must not show zero totals');
  assert.match(await evaluate('document.querySelector(".dashboard-error").textContent'),/Layanan sedang bermasalah/);
  await screenshot('initial-error.png');
  initialFailure = false;
  await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  assert.match(await evaluate('document.querySelector(".dashboard-empty").textContent'),/menambahkan kelas/);
  assert.equal(await evaluate('!!document.querySelector(".trend-panel")'),false,'Empty state has no empty chart');
  await checkContrast('.dashboard-empty a.primary');
  await screenshot('admin-empty.png');
  await evaluate(`document.querySelector('nav a[href="#santri-terakses"]').click()`);
  await until(()=>evaluate('!!document.querySelector("#santri-terakses .workspace-empty")'),'admin student empty state');
  assert.equal(await evaluate('document.querySelector("#santri-terakses .workspace-hint a").getAttribute("href")'),'#kelas','Admin without classes is sent to Kelas first');
  assert.equal(await evaluate('document.querySelector("#santri-terakses .records-add").disabled'),true,'Adding students waits for an active class');
  await screenshot('workspace-admin-empty.png');
  populated = true; await login(); await waitResults();
  assert.equal(await evaluate('document.querySelector(".access-overview").textContent.includes("Pertemuan")'),false);
  assert.match(await evaluate('document.querySelector(".dashboard-metrics").textContent'),/80%/);
  for (const selector of ['.dashboard-panel h2','.dashboard-panel .muted','.dashboard-filters label','.dashboard-filters select','.dashboard-filters select','.dashboard-filters button','.dashboard-metrics dt','.dashboard-metrics dd','.attendance-breakdown','.dashboard-status','.dashboard-panel th','.dashboard-panel td','.navigation-group .side-caption','.sidebar nav a.active']) await checkContrast(selector);
  await checkContrast('.dashboard-filters select','borderTopColor',3);
  await evaluate('document.querySelector(".dashboard-filters select").focus()');
  await key('Tab');
  assert.equal(await evaluate('(()=>{const s=getComputedStyle(document.activeElement);return s.outlineStyle!=="none"&&parseFloat(s.outlineWidth)>=3})()'),true,'Keyboard focus outline visible');
  await checkContrast(':focus','outlineColor',3);
  assert.equal(await evaluate('[...document.querySelectorAll(".dashboard-classes a")].every(e=>e.getBoundingClientRect().height>=44)'),true,'Report links meet touch size');
  for (const [width,height] of [[1920,1080],[1366,900],[768,1024],[390,844],[320,700]]) {
    await viewport(width,height); await pause(100);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`No page overflow ${width}`);
    const gap = await evaluate('(()=>{const m=document.querySelector(".dashboard-page").getBoundingClientRect(),a=document.querySelector(".main-area").getBoundingClientRect();return Math.abs(m.left-a.left)+Math.abs(m.right-a.right)})()');
    assert.ok(gap<2,`Dashboard fills workspace ${width}`);
    assert.equal(await evaluate('[...document.querySelectorAll(".dashboard-filters select,.dashboard-filters select,.dashboard-filters button")].every(e=>e.getBoundingClientRect().height>=44)'),true);
    await screenshot(`populated-${width}.png`);
  }
  await viewport(390,400);
  for (const selector of ['.dashboard-filters select','.dashboard-filters select','.dashboard-filters button','.dashboard-explainer summary','.dashboard-classes a']) {
    assert.equal(await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'center'});el.focus();const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&document.activeElement===el})()`),true,`Reachable in short viewport: ${selector}`);
  }
  await viewport(390,844);
  await evaluate('document.querySelector(".mobile-menu").click()');
  await until(()=>evaluate('document.activeElement.classList.contains("close-nav")'),'drawer focus');
  await until(()=>evaluate('Math.abs(document.querySelector(".sidebar").getBoundingClientRect().left)<1'),'drawer animation settled');
  await checkContrast('.mobile-menu','color',3);
  assert.equal(await evaluate('document.querySelector(".main-area").inert'),true);
  await key('Tab','Tab',8);
  assert.equal(await evaluate('document.activeElement.getAttribute("href")'), '#kata-sandi');
  await key('Tab');
  assert.equal(await evaluate('document.activeElement.classList.contains("close-nav")'),true);
  await screenshot('mobile-menu.png');
  await key('Escape');
  await until(()=>evaluate('document.activeElement.classList.contains("mobile-menu")'),'focus restored');
  await evaluate('document.querySelector(".mobile-menu").click()');
  await evaluate(`document.querySelector('nav a[href="#santri-terakses"]').click()`);
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Santri"'),'navigation');
  assert.equal(await evaluate('document.querySelector(".main-area").inert'),false);
  await evaluate('history.back()');
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'history back');
  await viewport(1366,900);
  // Filters load as soon as they change; a pending request keeps the previous result on screen.
  const oldHeading = await evaluate('document.querySelector(".dashboard-result>h3").textContent');
  let release;
  holdResponse = new Promise(resolve=>{release=resolve;});
  const before = dashboardRequests;
  await evaluate('{for(const [c,v] of [["month","02"],["year","2025"]]){const s=document.querySelector(".dashboard-filters ."+c+"-field select");s.value=v;s.dispatchEvent(new Event("change",{bubbles:true}));}}');
  await until(()=>dashboardRequests===before+1,'month change loads automatically');
  await submit(); await submit();
  assert.equal(dashboardRequests,before+1,'One pending request');
  assert.equal(await evaluate('document.querySelector(".dashboard-result").getAttribute("aria-busy")'),'true');
  assert.equal(await evaluate('document.querySelector(".dashboard-filters button").disabled'),true);
  assert.equal(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),oldHeading);
  await screenshot('pending.png');
  dashboardFailure=true; release(); holdResponse=null;
  await waitResults();
  assert.match(await evaluate('document.querySelector(".dashboard-error").textContent'),/Hasil terakhir/);
  assert.equal(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),oldHeading);
  assert.equal(await evaluate('!!document.querySelector(".filter-pending")'),true,'Failed change says the old filter is still shown');
  assert.equal(dashboardRequests,before+1,'A failed automatic load is not retried by itself');
  await screenshot('refresh-error.png');
  dashboardFailure=false; await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  assert.match(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),/Februari 2025/);
  assert.equal(await evaluate('!!document.querySelector(".filter-pending")'),false);
  await evaluate('[...document.querySelectorAll(".dashboard-classes button")].find(b=>b.textContent==="Berikutnya").click()');
  await waitResults(); assert.equal(lastQuery.get('date'),'2025-02-01','Pagination uses the shown month'); assert.equal(lastQuery.get('offset'),'50');
  await evaluate('[...document.querySelectorAll(".dashboard-classes button")].find(b=>b.textContent==="Sebelumnya").click()');
  await waitResults();
  dashboardFailure=true;
  await evaluate('[...document.querySelectorAll(".dashboard-classes button")].find(b=>b.textContent==="Berikutnya").click()');
  await waitResults();
  const failedQuery = Object.fromEntries(lastQuery);
  assert.equal(failedQuery.offset,'50');
  dashboardFailure=false;
  await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  assert.deepEqual(Object.fromEntries(lastQuery),failedQuery,'Retry repeats the failed page');
  await evaluate('document.querySelector(".dashboard-filters label:not(.month-field):not(.year-field) select").value="class-1";document.querySelector(".dashboard-filters label:not(.month-field):not(.year-field) select").dispatchEvent(new Event("change",{bubbles:true}))');
  await until(()=>lastQuery.get('classId')==='class-1','class change loads automatically'); await waitResults();
  assert.match(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),new RegExp(className));
  noScores = true; await submit(); await waitResults();
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".dashboard-metrics dd")].map(e=>e.textContent)'),['4','0%','—'],'Zero attendance differs from missing fluency');
  noScores = false; await submit(); await waitResults();
  const links = await evaluate('[...document.querySelectorAll(".sidebar nav a")].map(a=>a.getAttribute("href"))');
  for (const href of links) {
    await evaluate(`document.querySelector('nav a[href="${href}"]').click()`);
    await until(()=>evaluate(`document.querySelector('nav a[href="${href}"]').getAttribute('aria-current')==='page'`),`Navigate ${href}`);
    assert.ok(await evaluate('document.querySelector(".access-heading h1").textContent.length>0'));
    if (href === '#ringkasan') continue;
    for (const [width,height] of [[1920,1080],[1366,900],[768,1024],[390,844],[320,700]]) {
      await viewport(width,height);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`${href} no overflow at ${width}`);
      assert.ok(await evaluate('(()=>{const m=document.querySelector("main").getBoundingClientRect(),a=document.querySelector(".main-area").getBoundingClientRect();return Math.abs(m.left-a.left)+Math.abs(m.right-a.right)<2})()'),`${href} fills workspace`);
      assert.equal(await evaluate('[...document.querySelectorAll("main button,main input:not([type=checkbox]),main select")].filter(e=>e.getClientRects().length).every(e=>e.getBoundingClientRect().height>=44)'),true,`${href} touch targets at ${width}`);
      if (href === '#santri-terakses') assert.equal(await evaluate('[...document.querySelectorAll("#santri-terakses .record-row")].every(e=>e.getBoundingClientRect().height<200)'),true,`Student rows remain readable at ${width}: ${await evaluate('[...document.querySelectorAll("#santri-terakses .record-row")].map(e=>Math.round(e.getBoundingClientRect().height))')}`);
      if (width===320) {
        const previousFont=await evaluate('document.documentElement.style.fontFamily');
        try {
          await evaluate('document.documentElement.style.fontFamily="Verdana, sans-serif"');
          const header=await evaluate('(()=>{const b=document.querySelector(".topbar .top-right button").getBoundingClientRect();return {page:document.documentElement.scrollWidth,viewport:innerWidth,buttonRight:b.right}})()');
          assert.ok(header.page<=header.viewport && header.buttonRight<=header.viewport-16,`${href} header fits at 320 with wide font metrics: ${JSON.stringify(header)}`);
        } finally { await evaluate(`document.documentElement.style.fontFamily=${JSON.stringify(previousFont)}`); }
      }
      if (width===390 || width===1920) await screenshot(`workspace-${href.slice(1)}-${width}.png`);
    }
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`${href} fits mobile`);
    assert.equal(await evaluate('[...document.querySelectorAll("main td.empty")].filter(e=>e.getClientRects().length).every(e=>e.closest(".table-wrap").scrollWidth<=e.closest(".table-wrap").clientWidth+1)'),true,`${href} empty messages fit without horizontal scrolling`);
  }
  await viewport(1366,900);
  await evaluate(`document.querySelector('nav a[href="#santri-terakses"]').click()`);
  await until(()=>evaluate('!!document.querySelector("#santri-terakses .records-toolbar")'),'student filters');
  await until(()=>evaluate('!!document.querySelector("#santri-terakses .record-menu-toggle")'),'student row menu');
  assert.ok(await evaluate('document.querySelector("#santri-terakses .record-menu-text").getBoundingClientRect().width>20'),'The row menu shows the Kelola label the copy refers to');
  assert.equal(await evaluate('!!document.querySelector(`nav a[href="#data-santri"]`)'),false,'One student menu item only');
  await checkContrast('#santri-terakses .record-name'); await checkContrast('#santri-terakses .record-meta');
  await checkContrast('#santri-terakses .result-count');
  await checkContrast('#santri-terakses .records-search input','borderTopColor',3);
  await evaluate('document.querySelector("#santri-terakses .records-search input").focus()'); await key('Tab');
  assert.equal(await evaluate('document.activeElement===document.querySelector("#santri-terakses .records-toolbar select")'),true,'Student filters follow keyboard order');
  await checkContrast('#santri-terakses .records-toolbar select:focus','outlineColor',3);
  await evaluate('document.documentElement.style.zoom="2"'); await viewport(683,450);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'Student workspace reflows at 200% CSS zoom');
  await evaluate('document.documentElement.style.zoom=""'); await viewport(1366,900);
  const filter = (selector,value,event='change') => evaluate(`{const e=document.querySelector(${JSON.stringify(selector)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));}`);
  const statusFilter = label => evaluate(`[...document.querySelectorAll("#santri-terakses .records-filter button")].find(b=>b.textContent.startsWith(${JSON.stringify(label)})).click()`);
  assert.equal(await evaluate('document.querySelectorAll("#santri-terakses .record-row").length'),1,'Admin list starts on active students');
  await statusFilter('Semua');
  await filter('#santri-terakses .records-search input','test-1','input');
  await until(()=>evaluate('document.querySelectorAll("#santri-terakses .record-row").length===1'),'search by temporary ID');
  assert.match(await evaluate('document.querySelector("#santri-terakses .records-rows").textContent'),/Santri Uji/);
  await filter('#santri-terakses .records-search input','nonaktif','input');
  await until(()=>evaluate('document.querySelector("#santri-terakses .records-rows")?.textContent.includes("Santri Nonaktif")'),'search by name');
  await checkContrast('#santri-terakses .record-state');
  assert.equal(await evaluate('document.querySelector("#santri-terakses .record-state").textContent'),'Keluar','Inactive row says why the student left');
  assert.match(await evaluate('document.querySelector("#santri-terakses .record-row.inactive .record-meta").textContent'),/hingga 1 Mar 2026/,'Inactive row shows the exit date');
  await filter('#santri-terakses .records-search input','','input');
  await statusFilter('Aktif');
  await until(()=>evaluate('document.querySelectorAll("#santri-terakses .record-row").length===1 && !document.querySelector("#santri-terakses .record-row.inactive")'),'filter active');
  assert.equal(await evaluate('document.querySelectorAll("#santri-terakses .record-state").length'),0,'Active filter does not repeat an Aktif badge on every row');
  assert.equal(await evaluate('[...document.querySelectorAll("#santri-terakses .records-filter button")].some(b=>b.textContent.startsWith("Nonaktif"))'),false,'Nonaktif filter appears only for students without a recorded reason');
  await statusFilter('Keluar');
  await until(()=>evaluate('document.querySelector("#santri-terakses .records-rows")?.textContent.includes("TEMP-2")'),'filter inactive');
  await filter('#santri-terakses .records-toolbar select','class-1');
  await until(()=>evaluate('!!document.querySelector("#santri-terakses .workspace-empty")'),'combined filter no matches');
  assert.match(await evaluate('document.querySelector("#santri-terakses .workspace-empty").textContent'),/Tidak ada santri yang cocok/);
  await evaluate('document.querySelector("#santri-terakses .workspace-empty button").click()');
  await until(()=>evaluate('document.querySelectorAll("#santri-terakses .record-row").length===2'),'reset filters');
  await evaluate('document.querySelector("#santri-terakses button[aria-label^=\\"Lihat riwayat\\"]").click()');
  await until(()=>evaluate('document.querySelector("main").textContent.includes("Belum ada pertemuan terkirim pada periode ini.")'),'student history');
  assert.equal(await evaluate('document.activeElement.id'),'student-history','History action focuses its result');
  await evaluate(`document.querySelector('nav a[href="#laporan-kelas"]').click()`);
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Laporan Kelas"'),'report view');
  await filter('#laporan-kelas select','class-1');
  await filter('#laporan-kelas input','2026-12-01','input');
  await evaluate('document.querySelector("#laporan-kelas form").requestSubmit()');
  await until(()=>evaluate('!!document.querySelector("#laporan-kelas .report-exports a[target]")?.getAttribute("href").includes("date=2026-12-01") && document.querySelector("#laporan-kelas h3")?.textContent.endsWith("Desember 2026")'),'report loaded for chosen date');
  reportFailure=true;
  await filter('#laporan-kelas input','2026-11-01','input');
  await evaluate('document.querySelector("#laporan-kelas form").requestSubmit()');
  await until(()=>evaluate('!!document.querySelector("#laporan-kelas [role=alert]")'),'report error');
  assert.match(await evaluate('document.querySelector("#laporan-kelas [role=alert]").textContent'),/Hasil terakhir masih ditampilkan/);
  assert.match(await evaluate('document.querySelector("#laporan-kelas h3").textContent'),/Desember 2026$/);
  assert.match(await evaluate('document.querySelector("#laporan-kelas .report-exports a[target]").getAttribute("href")'),/date=2026-12-01/);
  reportFailure=false;
  await evaluate(`document.querySelector('nav a[href="#audit"]').click()`);
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Riwayat Audit"'),'audit view');
  await evaluate('document.querySelector("#audit .audit-filters .form-actions button").click()');
  await until(()=>evaluate('!!document.querySelector("#audit table")'),'audit loaded');
  assert.match(await evaluate('document.querySelector("#audit table").textContent'),/Belum ada catatan audit/);
  await filter('#audit .audit-filters select','rapor');
  await until(()=>evaluate('document.querySelector("#audit table")?.textContent.includes("Tidak ada catatan audit untuk filter ini")'),'audit module filter applied');
  await filter('#audit .audit-filters select','');
  await evaluate(`document.querySelector('nav a[href="#kata-sandi"]').click()`);
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Kata Sandi"'),'password view');
  await filter('#kata-sandi input[name=currentPassword]','synthetic-current','input');
  await filter('#kata-sandi input[name=newPassword]','synthetic-new-password','input');
  await filter('#kata-sandi input[name=confirmation]','synthetic-mismatch','input');
  await evaluate('document.querySelector("#kata-sandi form").requestSubmit()');
  await until(()=>evaluate('document.querySelector(".notice[role=alert]")?.textContent.includes("Konfirmasi kata sandi baru tidak cocok")'),'password validation');
  assert.equal(await evaluate('!!document.querySelector("#kata-sandi form [role=alert]")'),true,'Validation feedback belongs to the submitting form');
  await filter('#kata-sandi input[name=newPassword]','synthetic-mismatch','input');
  assert.equal(await evaluate('document.querySelector("#password-change").checkValidity()'),true,'Editing new password clears stale confirmation error');
  await evaluate('document.querySelector("#password-change").requestSubmit()');
  await until(()=>evaluate('document.querySelector("#feedback-password-change")?.textContent.includes("Kata sandi diubah")'),'password mismatch recovery');
  await evaluate('document.querySelector("#password-change").reset()');
  await checkWorkspaceDetails({evaluate,until,viewport,screenshot,key,className,setAccept:value=>acceptNavigation=value});
  await evaluate(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'return dashboard');
  await evaluate('location.hash="#pembelajaran"');
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Pembelajaran"'),'native hash navigation');
  await evaluate(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'return from native hash');
  await evaluate(`document.querySelector('nav a[href="#pembelajaran"]').click()`);
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Pembelajaran"'),'lesson view');
  await evaluate(`{const e=document.querySelector('#pembelajaran > label select');e.value='class-1';e.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await until(()=>evaluate(`!!document.querySelector('#pembelajaran .lesson-list button:not(:disabled)')`),'lesson list');
  await evaluate(`{const e=document.querySelector('#pembelajaran .lesson-list button:not(:disabled)');e.click();}`);
  await until(()=>evaluate('!!document.querySelector("#pembelajaran .lesson-fields input[aria-label^=Jilid]")'),'lesson inputs');
  await evaluate(`{const e=document.querySelector('#pembelajaran .lesson-fields input[aria-label^=Jilid]');e.value='Jilid edit';e.dispatchEvent(new Event('input',{bubbles:true}));}`);
  // Delay the router's rollback to expose premature hash-driven view changes.
  await evaluate(`window.__historyGo=history.go;history.go=function(delta){if(delta===1){window.__releaseRollback=()=>window.__historyGo.call(history,delta);}else window.__historyGo.call(history,delta);};history.back();`);
  await until(()=>evaluate('typeof window.__releaseRollback==="function"'),'cancelled Back rollback scheduled');
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
  assert.equal(await evaluate('document.querySelector(".access-heading h1").textContent'),'Pembelajaran','Unconfirmed Back must not render its destination');
  const rollbackDialogs=dialogs;
  await evaluate('history.go=window.__historyGo;window.__releaseRollback()');
  await until(()=>dialogs===rollbackDialogs+1,'confirmation after delayed rollback');
  await until(()=>evaluate('location.hash==="#pembelajaran" && !document.querySelector("dialog[open]")'),'cancelled delayed Back');
  async function checkCancelledNavigation(action) {
    const beforeDialogs=dialogs;
    await evaluate(action);
    await until(()=>dialogs===beforeDialogs+1,'unsaved changes confirmation');
    await until(()=>evaluate('location.hash==="#pembelajaran"'),'cancelled navigation restored');
    assert.equal(await evaluate('location.hash'),'#pembelajaran','Cancelled navigation preserves URL');
    assert.equal(await evaluate('document.querySelector(".access-heading h1").textContent'),'Pembelajaran');
    assert.equal(await evaluate('document.querySelector("#pembelajaran .lesson-fields input[aria-label^=Jilid]").value'),'Jilid edit');
  }
  await checkCancelledNavigation(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  await viewport(390,844);
  await evaluate('document.querySelector(".mobile-menu").click()');
  await until(()=>evaluate('document.activeElement.classList.contains("close-nav")'),'dirty drawer focus');
  await checkCancelledNavigation(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  assert.equal(await evaluate('document.querySelector(".main-area").inert'),true,'Cancel keeps drawer open');
  await key('Escape');
  await viewport(1366,900);
  await checkCancelledNavigation('history.back()');
  // A slow router must finish Back before the next Forward confirmation is tested.
  await send('Emulation.setCPUThrottlingRate',{rate:20});
  acceptNavigation=true;
  let beforeDialogs=dialogs;
  await evaluate('history.back()');
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'confirmed back');
  assert.equal(dialogs,beforeDialogs+1);
  acceptNavigation=false; beforeDialogs=dialogs;
  await evaluate('history.forward()');
  await until(()=>evaluate('location.hash==="#pembelajaran" && document.querySelector(".access-heading h1").textContent==="Pembelajaran"'),'clean forward');
  assert.equal(dialogs,beforeDialogs,'Forward after discarding does not prompt again');
  assert.equal(await evaluate('!!document.querySelector("#pembelajaran .lesson-fields")'),false,'Discarded lesson editor is closed until reloaded');
  await evaluate(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'clean menu link');
  assert.equal(dialogs,beforeDialogs,'No stale draft blocks the next menu');
  await send('Emulation.setCPUThrottlingRate',{rate:1});
  await evaluate('document.documentElement.style.zoom="2"'); await viewport(683,450);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'200% CSS zoom reflows');
  await screenshot('zoom.png'); await evaluate('document.documentElement.style.zoom=""');
  role='admin'; await login(); acceptNavigation=false;
  await checkAdminForms({evaluate,until,viewport,key,setAccept:value=>acceptNavigation=value});
  await checkFeedback({evaluate,until,viewport,screenshot,setAuto:value=>autoConfirm=value,setAccept:value=>acceptNavigation=value});
  await checkMatrixSync({evaluate,until,setAccept:value=>acceptNavigation=value});
  await checkRoleFlows({role,evaluate,until,viewport,screenshot,key,send,download,setAccept:value=>acceptNavigation=value});
    await checkHeader({role,evaluate,until,viewport,screenshot,key,login,setAuto:value=>autoConfirm=value});
  for (const nextRole of ['guru','wali']) {
    setCardState(nextRole==='wali'?'approved':'draft');
    role=nextRole; populated=false; await viewport(390,844); await login(); await waitResults();
    assert.equal(await evaluate(`!!document.querySelector('nav a[href="#akun-akses"]')`),false,'Admin actions hidden');
    assert.match(await evaluate('document.querySelector(".dashboard-empty").textContent'),role==='guru'?/ditugaskan/:/terhubung/);
    assert.equal(await evaluate('!!document.querySelector(".dashboard-filters label:not(.month-field):not(.year-field) select")'),role!=='wali');
    await screenshot(`${role}-empty.png`);
    await evaluate(`document.querySelector('nav a[href="#santri-terakses"]').click()`);
    await until(()=>evaluate('!!document.querySelector("#santri-terakses .workspace-empty")'),'role student empty state');
    assert.equal(await evaluate('!!document.querySelector("#santri-terakses a")'),false,'No administrative CTA for guru/wali');
    assert.match(await evaluate('document.querySelector("#santri-terakses .workspace-empty").textContent'),/Hubungi pengelola/);
    await screenshot(`workspace-${role}-empty.png`);
    populated=true; await login(); await waitResults();
    assert.equal(await evaluate('!!document.querySelector(".dashboard-classes table")'),role!=='wali');
    assert.equal(await evaluate('!!document.querySelector(".access-overview")'),role!=='wali','Wali home has no separate count box');
    await screenshot(`${role}-populated.png`);
    acceptNavigation=false;
    const roleLinks = await evaluate('[...document.querySelectorAll(".sidebar nav a")].map(a=>a.getAttribute("href"))');
    for (const href of roleLinks.filter(href=>href!=='#ringkasan')) {
      await evaluate(`document.querySelector('nav a[href="${href}"]').click()`);
      await until(()=>evaluate(`document.querySelector('nav a[href="${href}"]').getAttribute('aria-current')==='page'`),`${role} ${href}`);
      for(const width of [320,390,768,1366,1920]) { await viewport(width,900); assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`${role} ${href} overflow ${width}`); }
    }
    // Guru and wali see the TPQ and its mudir on their dashboard: in the header on wide screens, under the greeting on phones.
    await evaluate(`document.querySelector('nav a[href="#ringkasan"]').click()`);
    await until(()=>evaluate('location.hash==="#ringkasan"'),`${role} dashboard`);
    await viewport(1366,900);
    assert.equal(await evaluate('(()=>{const e=document.querySelector(".topbar .org-mudir");return !!e&&e.getClientRects().length>0&&e.textContent.includes("Widodo S.E.I., M.E")})()'),true,`${role} header shows the mudir`);
    await viewport(390,844);
    assert.equal(await evaluate('(()=>{const e=document.querySelector(".dashboard-identity");return !!e&&e.getClientRects().length>0&&e.textContent.includes("Mudir: Widodo S.E.I., M.E")})()'),true,`${role} phone dashboard shows the mudir`);
    await viewport(1366,900);
    if (role === 'wali') {
      // Wali: only the days the child has lessons, the child named on the class row, no teacher uniform or edit controls.
      await evaluate(`document.querySelector('nav a[href="#jadwal"]').click()`);
      await until(()=>evaluate('!!document.querySelector("#jadwal .schedule-row")'),'wali schedule');
      assert.deepEqual(await evaluate('[...document.querySelectorAll("#jadwal .schedule-day h3")].map(h=>h.textContent)'),['Senin'],'Wali sees only days with lessons');
      assert.match(await evaluate('document.querySelector("#jadwal .schedule-row").textContent'),/Santri Uji.*Ustadzah Guru Uji/s,'Wali sees the child and teacher');
      assert.equal(await evaluate('!!document.querySelector("#jadwal .schedule-uniform, #jadwal .records-add, #jadwal .schedule-clash, #jadwal button[aria-label^=\\"Ubah\\"]")'),false,'Wali has no uniform, warnings or edit controls');
    }
    await checkRoleFlows({role,evaluate,until,viewport,screenshot,key,send,download,setAccept:value=>acceptNavigation=value});
    await checkHeader({role,evaluate,until,viewport,screenshot,key,login,setAuto:value=>autoConfirm=value});
  }
  // Dashboard "Hari ini": one tap starts today's lesson, phone rows stay compact until progress is needed,
  // and admin opens the rapor matrix of a class with reports awaiting approval.
  {
    role='guru'; await viewport(1366,900); await login();
    await until(()=>evaluate('!!document.querySelector(".task-panel .task-list a")'),'today tasks');
    assert.equal(taskDates.at(-1),localToday,'Tasks use the device date');
    assert.match(await evaluate('document.querySelector(".task-list li").textContent'),/Belum dicatat/);
    assert.match(await evaluate('document.querySelector(".task-list li").textContent'),/15:30–16:40 · Sesi 1 · Masjid Al-Makmur/,'Today row shows the scheduled time and place');
    assert.doesNotMatch(await evaluate('document.querySelector(".task-list li").textContent'),/Ustadzah/,'A guru does not see their own name on their lessons');
    assert.match(await evaluate('document.querySelector(".task-head").textContent'),/Seragam Batik Abu/,'Today shows the uniform');
    assert.ok(await evaluate('document.querySelector(".task-panel").compareDocumentPosition(document.querySelector("#ringkasan")) & Node.DOCUMENT_POSITION_FOLLOWING'),'Tasks come before the monthly report');
    // Santri terbaik dan terendah per kelas yang diampu, each with the parts of its score.
    await until(()=>evaluate('!!document.querySelector(".class-standings .standing-list li")'),'guru standings');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".class-standings .standing-list.top li button")].map(b=>b.textContent)'),['Santri Uji','Santri Kedua','Santri Ketiga'],'Three best santri of the class');
    assert.match(await evaluate('document.querySelector(".class-standings .standing-list.bottom li").textContent'),/Santri Keempat\s*64\s*Hadir 60% · Lancar — · Adab baik 67%/,'Lowest list shows the score and its parts');
    assert.match(await evaluate('document.querySelector(".class-standings").textContent'),/1 santri belum diperingkat/,'Unranked santri are counted, not hidden');
    const creates=lessonCreates.length;
    await evaluate('document.querySelector(".task-list a").click()');
    await until(()=>lessonCreates.length===creates+1,'today lesson created');
    assert.deepEqual({classId:lessonCreates.at(-1).classId,date:lessonCreates.at(-1).date},{classId:'class-1',date:localToday});
    await until(()=>evaluate('location.hash==="#pembelajaran" && !!document.querySelector("#pembelajaran .lesson-table tbody tr")'),'lesson editor from dashboard');
    await until(()=>evaluate('document.activeElement?.id==="lesson-editor-title"'),'new draft opens at its editor');
    // Scrolled up to the title, unless the page ends first (a short one-student draft at 1366).
    assert.ok(await evaluate('document.querySelector("#lesson-editor-title").getBoundingClientRect().top<160 || Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-2'),'Editor title is scrolled to the top, below the header');
    assert.ok(await evaluate('scrollY>0'),'Opening a draft scrolls past the picker');
    assert.equal(await evaluate('document.querySelector("#pembelajaran .lesson-start button").className'),'outline','Kirim is the only primary while a lesson is open');
    await viewport(390,844); await pause(200);
    assert.equal(await evaluate('getComputedStyle(document.querySelector("#pembelajaran .lesson-start")).display'),'none','Start buttons fold with the list on phones while editing');
    const row='#pembelajaran .lesson-table tbody tr', shown=label=>`getComputedStyle(document.querySelector('${row} td[data-label="${label}"]')).display!=="none"`;
    assert.equal(await evaluate(shown('Jilid')),false,'Unrecorded student is a compact row on phones');
    await evaluate(`document.querySelector('${row} input[value=Hadir]').click()`); await pause(100);
    assert.equal(await evaluate(shown('Jilid')),true,'Choosing Hadir opens progress fields');
    assert.equal(await evaluate('!!document.querySelector("#pembelajaran .dirty-hint")'),false,'The lesson shows unsaved state once, in the sticky bar');
    assert.ok((await evaluate('document.querySelector("#pembelajaran .lesson-progress").textContent')).includes('Belum disimpan'),'Sticky bar says Belum disimpan');
    assert.equal(await evaluate(`document.querySelector('${row} .entry-toggle').getAttribute('aria-expanded')`),'true');
    await evaluate(`document.querySelector('${row} .entry-toggle').click()`); await pause(100);
    assert.equal(await evaluate(shown('Jilid')),false,'Progress fields can be closed');
    assert.equal(await evaluate(`document.querySelector('${row} .entry-toggle').textContent.trim()`),'Isi capaian');
    // The sticky bar is one row with readiness (Hadir without progress is not ready yet); the delete action sits outside it.
    assert.match(await evaluate('document.querySelector("#pembelajaran .lesson-progress").textContent'),/^Lengkap 0\/\d+/);
    assert.ok(await evaluate('!!document.querySelector("#pembelajaran .lesson-progress button.lesson-next")'),'Readiness count jumps to the next incomplete student');
    for (const width of [390,320]) {
      await viewport(width,700); await pause(150);
      assert.ok(await evaluate('document.querySelector("#pembelajaran .lesson-actions").getBoundingClientRect().height')<=(width===390?72:96),`Lesson action bar stays compact at ${width}`);
      assert.equal(await evaluate('Array.from(document.querySelectorAll("#pembelajaran .lesson-actions button")).every(e=>e.getBoundingClientRect().height<=46)'),true,`Lesson bar labels do not wrap at ${width}`);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Lesson bar fits ${width}`);
    }
    assert.equal(await evaluate('Array.from(document.querySelectorAll("#pembelajaran .lesson-actions .form-actions button")).map(e=>e.textContent).join("|")'),'Simpan draf|Kirim pertemuan','Short labels keep their full names');
    assert.equal(await evaluate('!!document.querySelector("#pembelajaran .lesson-actions .danger-text")'),false,'Delete is not in the sticky bar');
    const listShown=()=>evaluate('getComputedStyle(document.querySelector("#lesson-list-body")).display!=="none"');
    assert.equal(await listShown(),false,'Lesson list folds on phones while a lesson is open');
    await evaluate('document.querySelector("#pembelajaran .lesson-list-toggle").click()'); await pause(100);
    assert.equal(await listShown(),true,'Ganti pertemuan opens the list');
    await evaluate('document.querySelector("#pembelajaran .lesson-list-toggle").click()'); await pause(100);
    await evaluate(`document.querySelector('${row} input[value=Alpa]').click()`);
    await until(()=>evaluate(`getComputedStyle(document.querySelector('${row} input[value=Alpa]').closest('label')).backgroundColor==='rgb(161, 38, 34)'`),'Alpa reads red');
    assert.equal(await evaluate(shown('Jilid')),false,'Switching from Hadir to Alpa closes the progress fields');
    assert.equal(await evaluate(`document.querySelector('${row} input[aria-label^=Jilid]').value`),'','Hidden progress keeps its (empty) value');
    await viewport(390,844); await pause(150);
    await viewport(1366,900); await pause(200);
    assert.equal(await evaluate(shown('Jilid')),true,'Desktop keeps every column');
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('${row} .lesson-toggle')).display`),'none','Desktop has no row toggle');
    acceptNavigation=true; role='admin'; await login(); acceptNavigation=false;
    await until(()=>evaluate('!!document.querySelector("#pending-title")'),'pending approval');
    assert.match(await evaluate('document.querySelector(".task-group").textContent'),/2 rapor/);
    // Admin's real job leads: one primary action; today's lessons are a summary with the list on request.
    assert.equal(await evaluate('document.querySelectorAll(".task-panel a.primary").length'),1,'Only the first Periksa is primary');
    assert.match(await evaluate('document.querySelector(".task-summary").textContent'),/1 belum dicatat · 0 draf · 0 terkirim/);
    assert.equal(await evaluate('document.querySelector(".task-details").open'),false,'Per-class lessons stay collapsed for admin');
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".task-panel a.primary")).fontSize'),await evaluate('getComputedStyle(document.querySelector(".dashboard-filters button")).fontSize'),'Task links and buttons share one size');
    // Pemantauan harian: four figures, guru presensi, alpa, alpa beruntun and tunggakan; any past date can be chosen.
    await until(()=>evaluate('!!document.querySelector(".monitor-figures")'),'monitoring figures');
    assert.equal(monitorDates.at(-1),localToday,'Monitoring opens on today');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".monitor-figures > div")].map(e=>e.innerText.replace(/\\s+/g," "))'),
      ['Pembelajaran terkirim 0 dari 1 kelas terjadwal','Santri hadir 8 dari 10 Izin 1 · Sakit 0 · Alpa 1','Guru presensi 1 dari 1 terjadwal','Rapor menunggu 2 rapor'],'Monitoring figures');
    const teacherRows = await evaluate('[...document.querySelectorAll("[aria-labelledby=teacher-presence-title] li")].map(e=>e.innerText.replace(/\\s+/g," "))');
    assert.match(teacherRows[0],/Ustadzah Guru Uji Terjadwal Sesi 1 · .* · Dicentang: H, Sesi 1 Sudah presensi/,'Scheduled guru with presensi');
    assert.match(teacherRows[1],/Ustadz Guru Pengganti Tidak terjadwal pada hari ini Belum presensi/,'Unscheduled guru listed');
    const attention = await evaluate('document.querySelector("[aria-labelledby=attention-title]").innerText.replace(/\\s+/g," ")');
    assert.match(attention,/Santri alpa pada tanggal ini Santri Uji/,'Alpa santri named');
    assert.match(attention,/alpa 4 pertemuan terakhir sejak/,'Alpa streak');
    assert.match(attention,/13 hari terjadwal semester ini .* di 7 kelas/,'Tunggakan total names the classes');
    assert.equal(await evaluate('document.querySelectorAll("[aria-labelledby=attention-title] .monitor-list li").length'),5,'Tunggakan starts with five classes');
    const firstBacklog = await evaluate('document.querySelector("[aria-labelledby=attention-title] .monitor-list li").innerText.replace(/\\s+/g," ")');
    assert.match(firstBacklog,/7 hari belum dikirim .*1 draf · Guru Uji Belum dikirim/,'Most overdue class first, one row per class');
    await evaluate('[...document.querySelectorAll("[aria-labelledby=attention-title] button")].find(b=>b.textContent==="Lihat semua (7 kelas)").click()');
    await until(()=>evaluate('document.querySelectorAll("[aria-labelledby=attention-title] .monitor-list li").length===7'),'all tunggakan');
    assert.match(await evaluate('[...document.querySelectorAll("[aria-labelledby=attention-title] .monitor-list li")].at(-1).innerText'),/Kelas X6[\s\S]*Masih draf/,'A class whose only day is a draft is marked');
    await evaluate('document.querySelector(".day-nav button[aria-label=\'Hari sebelumnya\']").click()');
    await until(()=>evaluate('document.querySelector("#task-title").textContent==="Pemantauan harian"'),'previous day');
    assert.notEqual(taskDates.at(-1),localToday,'Tasks follow the chosen date'); assert.equal(monitorDates.at(-1),taskDates.at(-1),'Monitoring follows the chosen date');
    assert.equal(await evaluate('document.querySelector(".task-details .task-list a").textContent'),'Buka kelas','A past day only opens the class');
    assert.equal(await evaluate('document.querySelector(".day-nav button[aria-label=\'Hari berikutnya\']").disabled'),false,'Next day available from the past');
    for (const width of [390, 1366]) { await viewport(width, 900); await pause(150); assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Monitoring fits ${width}px`); await screenshot(`admin-monitoring-${width}.png`); }
    await evaluate('[...document.querySelectorAll(".day-nav button")].find(b=>b.textContent.trim()==="Hari ini").click()');
    await until(()=>evaluate('document.querySelector("#task-title").textContent==="Hari ini"'),'back to today');
    assert.equal(await evaluate('document.querySelector(".day-nav button[aria-label=\'Hari berikutnya\']").disabled'),true,'No future dates');
    await evaluate('document.querySelector(".task-group .task-list a").click()');
    await until(()=>evaluate('location.hash==="#rapor-semester" && document.querySelector(".class-card-workspace select")?.value==="class-1"'),'matrix class from dashboard');
    assert.equal(await evaluate('document.querySelector(".class-card-workspace label:last-child select").value'),'period-1','Matrix semester from dashboard');
    // Approval queue: submitted rapor first, identity and grade in the action bar, then straight on to the next one.
    const priorState=reportFixture().state;
    setCardState('submitted'); workspaceFixture.matrixQueue=true;
    await until(()=>evaluate('!document.querySelector(".class-card-workspace form button").disabled'),'matrix idle');
    await evaluate('document.querySelector(".class-card-workspace form button").click()');
    await until(()=>evaluate('document.querySelectorAll(".report-students li").length===3'),'queue listed');
    assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".report-students .report-student-name")).map(e=>e.textContent)'),['Santri Uji','Santri Kedua','Santri Antre'],'Submitted rapor come first for admin');
    await evaluate('document.querySelector(".report-students button[aria-label=\'Buka rapor Santri Uji\']").click()');
    await until(()=>evaluate('!!document.querySelector("#card-return-open")'),'submitted rapor open');
    assert.equal(await evaluate('document.querySelector("#rapor-semester").textContent.includes("Pilih kelas dan semester, lalu buka")'),false,'List instructions hide while a rapor is open');
    assert.equal(await evaluate('document.querySelector(".report-actions-id").textContent'),'Santri Uji','Submitted bar names the student only');
    assert.match(await evaluate('document.querySelector("#rapor-semester .report-result-summary").textContent'),/Predikat\s*B/,'Grade is read from the summary below the bar');
    acceptNavigation=true;
    await evaluate('Array.from(document.querySelectorAll("#rapor-semester .report-actions button")).find(e=>e.textContent==="Sahkan rapor").click()');
    await until(()=>evaluate('document.querySelector("#card-feedback")?.textContent.includes("1 rapor lagi menunggu pengesahan")'),'queue count after approval');
    acceptNavigation=false;
    await evaluate('Array.from(document.querySelectorAll("#card-feedback button")).find(e=>e.textContent==="Buka rapor berikutnya").click()');
    await until(()=>evaluate('document.querySelector("#rapor-semester .annual-summary h3")?.textContent.startsWith("Santri Kedua")'),'next rapor opened');
    // The last rapor of a class: no second "Kembali", but the next class still waiting.
    workspaceFixture.matrixQueue=false; setCardState('submitted');
    await evaluate('document.querySelector("#rapor-semester .report-back a").click()');
    await until(()=>evaluate('!document.querySelector(".class-card-workspace form button").disabled'),'matrix idle again');
    await evaluate('document.querySelector(".class-card-workspace form button").click()');
    await until(()=>evaluate('document.querySelectorAll(".report-students li").length===1'),'single rapor listed');
    // Cetak rapor massal: offered only once the class has an approved rapor, for the class and semester shown.
    assert.equal(await evaluate('!!document.querySelector(".report-class-print a")'),false,'No bulk print without an approved rapor');
    setCardState('approved');
    await evaluate('document.querySelector(".class-card-workspace form button").click()');
    await until(()=>evaluate('!!document.querySelector(".report-class-print a")'),'bulk print link');
    assert.deepEqual(await evaluate('(a=>[a.getAttribute("href"),a.target,a.textContent.trim()])(document.querySelector(".report-class-print a"))'),['/rapor-kelas?classId=class-1&periodId=period-1','_blank','Cetak semua rapor disahkan (1)'],'Bulk print link');
    setCardState('submitted');
    await evaluate('document.querySelector(".class-card-workspace form button").click()');
    await until(()=>evaluate('!document.querySelector(".report-class-print a") && document.querySelectorAll(".report-students li").length===1'),'submitted rapor listed again');
    await evaluate('document.querySelector(".report-students button[aria-label=\'Buka rapor Santri Uji\']").click()');
    await until(()=>evaluate('!!document.querySelector("#card-return-open")'),'last submitted rapor open');
    acceptNavigation=true;
    await evaluate('Array.from(document.querySelectorAll("#rapor-semester .report-actions button")).find(e=>e.textContent==="Sahkan rapor").click()');
    await until(()=>evaluate('document.querySelector("#card-feedback")?.textContent.includes("Tidak ada lagi rapor yang menunggu")'),'queue empty after approval');
    acceptNavigation=false;
    await until(()=>evaluate('!!document.querySelector("#card-feedback button.primary")'),'next class offered');
    assert.match(await evaluate('document.querySelector("#card-feedback button.primary").textContent'),/^Periksa .+\(2 rapor\)$/);
    assert.equal(await evaluate('Array.from(document.querySelectorAll("#rapor-semester a, #rapor-semester button")).filter(e=>e.textContent==="Kembali ke daftar rapor kelas").length'),1,'One way back to the class list');
    await evaluate('document.querySelector("#card-feedback button.primary").click()');
    await until(()=>evaluate('document.activeElement?.id==="report-class-title" && !document.querySelector("#rapor-semester .annual-summary")'),'next class list opened');
    setCardState(priorState);
  }
  // One linked child without history or rapor: the home card fills the panel, the rapor names the child instead of
  // offering empty choosers, and the empty history offers no figures or download.
  {
    const roleFlows=workspaceFixture.roleFlows;
    role='wali'; workspaceFixture.singleStudent=true; workspaceFixture.noCards=true; workspaceFixture.roleFlows=false;
    await viewport(1366,900); await login();
    await until(()=>evaluate('!!document.querySelector(".guardian-cards.single .guardian-facts")'),'single child card');
    assert.ok(await evaluate('!!(document.querySelector(".guardian-cards").compareDocumentPosition(document.querySelector("#ringkasan .dashboard-filters")) & Node.DOCUMENT_POSITION_FOLLOWING)'),'Wali sees the child before the month filter');
    assert.ok(await evaluate('document.querySelector(".guardian-card").getBoundingClientRect().width>=document.querySelector(".guardian-cards").getBoundingClientRect().width-1'),'Single child card fills the panel');
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".dashboard-status")).position'),'absolute','Summary sentence repeating the result heading is not shown');
    await evaluate(`document.querySelector('nav a[href="#rapor-semester"]').click()`);
    await until(()=>evaluate('document.querySelector("#rapor-semester .workspace-empty")?.textContent.includes("Belum ada rapor yang disahkan untuk Santri Uji")'),'no rapor message');
    assert.equal(await evaluate('document.querySelectorAll("#rapor-semester select").length'),0,'Single child needs no santri or rapor chooser');
    assert.match(await evaluate('document.querySelector("#rapor-semester .report-student").textContent'),/Santri Uji/);
    await evaluate(`document.querySelector('nav a[href="#santri-terakses"]').click()`);
    await until(()=>evaluate('!!document.querySelector(\'#santri-terakses [aria-label^="Lihat riwayat "]\')'),'history button');
    workspaceFixture.progressFailure=true;
    await evaluate(`document.querySelector('#santri-terakses [aria-label^="Lihat riwayat "]').click()`);
    await until(()=>evaluate('!!document.querySelector("#student-history [role=alert]")'),'history failure');
    workspaceFixture.progressFailure=false;
    assert.equal(await evaluate('[...document.querySelectorAll("#student-history button")].some(b=>b.textContent.trim()==="Coba lagi")'),true,'History failure offers a retry');
    await evaluate('[...document.querySelectorAll("#student-history button")].find(b=>b.textContent.trim()==="Coba lagi").click()');
    await until(()=>evaluate('document.querySelector("#student-history .workspace-empty")?.textContent.includes("Belum ada pertemuan terkirim")'),'empty history');
    assert.equal(await evaluate('!!document.querySelector("#student-history .report-stats, #student-history a[href*=\'format=csv\']")'),false,'Empty history has no zero figures or download');
    workspaceFixture.singleStudent=false; workspaceFixture.noCards=false; workspaceFixture.roleFlows=roleFlows;
  }
  // Wali daily card: pick an earlier date to read that day's sent record; a day without one says so.
  {
    const roleFlows=workspaceFixture.roleFlows;
    role='wali'; workspaceFixture.singleStudent=true; workspaceFixture.roleFlows=true;
    for (const width of [1366, 390]) {
      await viewport(width, 900); await login();
      await until(()=>evaluate('!!document.querySelector(".guardian-today .guardian-daily li")'),'daily card');
      assert.equal(await evaluate('document.querySelector("#guardian-today-title").textContent'),'Hari ini','Daily card opens on today');
      const pick = async date => { await evaluate(`(()=>{const e=document.querySelector('.guardian-day-nav input');e.value='${date}';e.dispatchEvent(new Event('change',{bubbles:true}));})()`); };
      await pick('2026-12-01');
      await until(()=>evaluate('!!document.querySelector(".guardian-daily-facts")'),'record of the chosen day');
      const text = await evaluate('document.querySelector(".guardian-daily").innerText');
      for (const part of ['Hadir', 'Jilid 3, hal. 12', 'Lancar', 'Baik', 'Catatan uji', 'Dicatat Ustadzah Guru Uji']) assert.ok(text.includes(part), `Daily record shows ${part}`);
      assert.equal(await evaluate('document.querySelector("#guardian-today-title").textContent'),'Catatan harian','Another day is titled Catatan harian');
      assert.equal(await evaluate('[...document.querySelectorAll(".guardian-day-nav button")].some(b=>b.textContent.trim()==="Hari ini")'),true,'Back to today');
      await evaluate('document.querySelector(".guardian-day-nav button[aria-label=\'Hari sebelumnya\']").click()');
      await until(()=>evaluate('document.querySelector(".guardian-daily")?.innerText.includes("Tidak ada jadwal mengaji pada tanggal ini.")'),'day without a record');
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`Daily card fits ${width}px`);
      await screenshot(`wali-daily-${width}.png`);
    }
    workspaceFixture.singleStudent=false; workspaceFixture.roleFlows=roleFlows; await viewport(1366,900);
  }
  dashboardFailure=true; await login();
  assert.equal(await evaluate('!!document.querySelector(".dashboard-result")'),false,'Initial summary failure has no fake results');
  assert.equal(await evaluate('!!document.querySelector(".dashboard-error button")'),true);
  dashboardFailure=false; await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  role='admin'; await login();
  await evaluate(`document.querySelector('nav a[href="#santri-terakses"]').click()`);
  await until(()=>evaluate('!document.querySelector("#santri-terakses").hidden'),'discard test student page');
  const masterDialogs=dialogs;
  await evaluate('document.querySelector("#data-santri .records-add").click()');
  await until(()=>evaluate('document.querySelector("#student-form").closest("dialog").open'),'student drawer for discard');
  await evaluate(`const e=document.querySelector('#student-form input');e.value='Draft to discard';e.dispatchEvent(new Event('input',{bubbles:true}));`);
  await evaluate(`document.querySelector('nav a[href="#santri-terakses"]').click()`);
  assert.equal(dialogs,masterDialogs,'Same menu does not ask to discard');
  acceptNavigation=false;
  await evaluate(`document.querySelector('nav a[href="#kelas"]').click()`);
  await until(()=>dialogs===masterDialogs+1,'cancel master discard');
  await until(()=>evaluate('!document.querySelector(".confirmation-dialog[open]")'),'master cancel closed');
  assert.equal(await evaluate('document.querySelector("#student-form input").value'),'Draft to discard','Cancel retains master input');
  acceptNavigation=true;
  await evaluate(`document.querySelector('nav a[href="#kelas"]').click()`);
  await until(()=>evaluate('location.hash==="#kelas"'),'master discard accepted');
  await until(()=>evaluate('!document.querySelector("#student-form").closest("dialog").open'),'master drawer discarded');
  acceptNavigation=false; const cleanDialogs=dialogs;
  for(const hash of ['#ringkasan','#santri-terakses','#kelas']) {
    await evaluate(`document.querySelector('nav a[href="${hash}"]').click()`);
    await until(()=>evaluate(`location.hash==="${hash}"`),'clean navigation after discard');
    assert.equal(dialogs,cleanDialogs,'Discarded master input does not prompt again');
  }
  // Kelas drill-down: a class outside any angkatan opens from "Belum masuk angkatan", then its roster; the breadcrumb returns.
  await until(()=>evaluate('!!document.querySelector(\'a.record-link[href="#kelas/angkatan/tanpa"]\')'),'unassigned angkatan group');
  await evaluate(`document.querySelector('a.record-link[href="#kelas/angkatan/tanpa"]').click()`);
  await until(()=>evaluate('location.hash==="#kelas/angkatan/tanpa" && !!document.querySelector(\'a.record-link[href="#kelas/kelas/class-1"]\')'),'angkatan level lists its classes');
  await evaluate(`document.querySelector('a.record-link[href="#kelas/kelas/class-1"]').click()`);
  await until(()=>evaluate('document.querySelector("#class-roster-title")?.textContent.includes("Kelas Al Quran")'),'class roster');
  assert.match(await evaluate('document.querySelector(".roster-table tbody tr").textContent'),/Santri Uji.*bin.*Ayah Uji/,'Roster shows bin/binti and the father name');
  assert.match(await evaluate('document.querySelector(".roster-facts").textContent'),/Jilid 5.*Guru Uji/,'Roster shows jilid and wali kelas');
  assert.equal(await evaluate('document.querySelector(".class-roster .records-head-actions button.primary").disabled'),true,'Pindahkan waits for a selection');
  await evaluate(`document.querySelector('.roster-table tbody input[type=checkbox]').click()`);
  await until(()=>evaluate('document.querySelector(".class-roster .records-head-actions button.primary").textContent.includes("Pindahkan (1)")'),'selection is counted on Pindahkan');
  // Tambah santri: one drawer for a new student, students from another class, or a student who left.
  await evaluate('[...document.querySelectorAll(".class-roster .records-head-actions button")].find(b=>b.textContent.includes("Tambah santri")).click()');
  await until(()=>evaluate('document.querySelector("#class-add-form")?.closest("dialog")?.open'),'Tambah santri drawer opens');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#class-add-form input[name=class-add-kind]")].map(i=>i.closest("label").textContent.trim())'),['Santri baru','Dari kelas lain','Lulus atau keluar'],'Three ways to add a student');
  assert.equal(await evaluate('!!document.querySelector("#class-add-form input[maxlength=\\"150\\"]")'),true,'Santri baru asks for the name');
  // A failed check puts focus on the invalid field itself, not on the first radio of the drawer.
  await evaluate('document.querySelector("#class-add-form button.primary").click()');
  await until(()=>evaluate('document.activeElement===document.querySelector("#class-add-form input[maxlength=\\"150\\"]") && document.querySelector("#class-add-form .drawer-error")?.textContent==="Isi nama santri."'),'validation focuses the invalid name, not the first radio');
  await evaluate('document.querySelector("#class-add-form input[value=kembali]").click()');
  await until(()=>evaluate('[...document.querySelectorAll("#class-add-form optgroup[label=Keluar] option")].some(o=>o.textContent.includes("Santri Nonaktif"))'),'students who left are listed by reason');
  await evaluate('document.querySelector("#class-add-form input[value=kelas]").click()');
  await until(()=>evaluate('document.querySelector("#class-add-form select")?.disabled && document.querySelector("#class-add-form select").textContent.includes("Tidak ada kelas lain")'),'no other class with active students');
  await evaluate('document.querySelector("#class-add-form").closest("dialog").querySelector("button[aria-label^=Tutup], .drawer-close")?.click()');
  await until(()=>evaluate('!document.querySelector("#class-add-form").closest("dialog").open'),'Tambah santri drawer closes');
  await evaluate(`document.querySelector('.class-crumbs a[href="#kelas"]').click()`);
  await until(()=>evaluate('location.hash==="#kelas" && document.querySelector("#class-list-title")?.textContent==="Angkatan"'),'breadcrumb returns to angkatan');
  // Guru: the teacher list shows the classes taught; the class drawer has them ticked; the detail shows personal data.
  await evaluate(`document.querySelector('nav a[href="#guru"]').click()`);
  await until(()=>evaluate('[...document.querySelectorAll("ul[aria-label=\\"Daftar guru\\"] .record-row")].some(r=>r.textContent.includes("Ustadzah Guru Uji") && r.textContent.includes("1 kelas"))'),'teacher row with greeting and class count');
  await evaluate('document.querySelector("button[aria-label=\\"Ubah kelas diampu Guru Uji\\"]").click()');
  await until(()=>evaluate('document.querySelector("#teacher-form")?.closest("dialog")?.open && document.querySelectorAll("#teacher-form .class-pick input:checked").length===1'),'class drawer ticks the taught class');
  await evaluate('document.querySelector("#teacher-form").closest("dialog").querySelector(".drawer-close, button[aria-label^=\\"Tutup\\"]")?.click()');
  await until(()=>evaluate('!document.querySelector("#teacher-form").closest("dialog").open'),'class drawer closes');
  await evaluate('document.querySelector("button[aria-label=\\"Data diri Guru Uji\\"]").click()');
  await until(()=>evaluate('document.querySelector("#teacher-panel-data")?.textContent.includes("0812 0000 0000")'),'teacher detail shows personal data');
  await evaluate('document.querySelector("button[aria-label=\\"Tutup detail guru\\"]").click()');
  await until(()=>evaluate('!document.querySelector("#teacher-detail-title")'),'teacher detail closes');
  // Mudir: header shows the TPQ and mudir; menu Mudir lists terms with status, newest deletable only.
  assert.match(await evaluate('document.querySelector(".topbar .org-identity").textContent'),/TPQ Riyadhul Jannah Indonesia.*Mudir: Widodo S\.E\.I\., M\.E/s,'Header shows the TPQ and its mudir');
  await evaluate(`document.querySelector('nav a[href="#mudir"]').click()`);
  await until(()=>evaluate('document.querySelectorAll("ul[aria-label=\\"Riwayat mudir\\"] .record-row").length===2'),'mudir history');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("ul[aria-label=\\"Riwayat mudir\\"] .record-state")].map(e=>e.textContent)'),['Aktif','Selesai'],'Terms show their status');
  assert.equal(await evaluate('document.querySelectorAll("#mudir button[aria-label^=\\"Hapus data mudir\\"]").length'),1,'Only the latest term can be deleted');
  assert.match(await evaluate('document.querySelector("#mudir .record-row").textContent'),/0852 2768 3832/,'Admin sees the phone');
  assert.match(await evaluate('document.querySelector("#mudir .record-row").textContent'),/Laki-laki · Lahir di Purworejo, .*1975 · Pendidikan S2 Ekonomi Syariah/,'Admin sees the mudir biodata');
  assert.match(await evaluate('[...document.querySelectorAll("#mudir ul[aria-label=\\"Riwayat mudir\\"] .record-row")][1].textContent'),/Biodata belum diisi/,'A term without biodata says so');
  await evaluate('document.querySelector("#mudir button[aria-label=\\"Ubah data mudir Widodo S.E.I., M.E\\"]").click()');
  await until(()=>evaluate('document.querySelector("#mudir-form")?.closest("dialog")?.open && document.querySelector("#mudir-form .mudir-bio select")?.value==="L" && [...document.querySelectorAll("#mudir-form .mudir-bio input")].some(i=>i.value==="Purworejo")'),'term drawer shows the biodata');
  await evaluate('document.querySelector("#mudir-form").closest("dialog").querySelector("button[aria-label^=Tutup], .drawer-close")?.click()');
  await until(()=>evaluate('!document.querySelector("#mudir-form").closest("dialog").open'),'term drawer closes');
  assert.match(await evaluate('document.querySelector("#mudir ul[aria-labelledby=mudir-place-title] .record-row")?.textContent ?? ""'),/Yogyakarta.*Tempat penandatanganan/s,'Admin sees the signature place');
  await evaluate('document.querySelector("#mudir button[aria-label=\\"Ubah tempat penandatanganan\\"]").click()');
  await until(()=>evaluate('document.querySelector("#mudir-form")?.closest("dialog")?.open && document.querySelector("#mudir-form input").value==="Yogyakarta"'),'place drawer opens with the current place');
  await evaluate('document.querySelector("#mudir-form").closest("dialog").querySelector("button[aria-label^=Tutup], .drawer-close")?.click()');
  await until(()=>evaluate('!document.querySelector("#mudir-form").closest("dialog").open'),'place drawer closes');
  // Jadwal KBM: per-day table with angkatan, Ustadz/Ustadzah teacher, activity and uniform; the edit drawer keeps the teacher.
  await evaluate(`document.querySelector('nav a[href="#jadwal"]').click()`);
  await until(()=>evaluate('[...document.querySelectorAll("#jadwal .schedule-row")].some(r=>r.textContent.includes("Ustadzah Guru Uji") && r.textContent.includes("Angkatan 4") && r.textContent.includes("Masjid Al-Makmur"))'),'schedule row with teacher and place');
  // Desktop: a week grid, days across and sessions down, today's column marked, uniform under each day.
  assert.match(await evaluate('document.querySelector("#jadwal table.schedule-week thead").textContent'),/Senin.*Batik Abu/s,'Week grid shows each day with its uniform');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#jadwal .schedule-week tbody th")].map(t=>t.textContent)'),['Sesi 1','Istirahat'],'Grid rows are sessions and shared activities in time order');
  assert.match(await evaluate('document.querySelector("#jadwal .schedule-week th[aria-current=date]")?.textContent ?? ""'),/Hari ini/,'Today is marked in the week grid');
  assert.match(await evaluate('document.querySelector("#jadwal .schedule-clash-note")?.textContent ?? ""'),/1 jadwal berlabel/,'Clashes are summed up above the grid');
  await evaluate('(()=>{const s=[...document.querySelectorAll("#jadwal .schedule-filters select")][1];s.value="class-1";s.dispatchEvent(new Event("change",{bubbles:true}))})()');
  await until(()=>evaluate('(document.querySelector("#jadwal .schedule-filter-note")?.textContent ?? "").includes("Menampilkan 1 dari 1 jadwal kelas")'),'class filter narrows the grid');
  await evaluate('[...document.querySelectorAll("#jadwal .schedule-filter-note button")][0].click()');
  await until(()=>evaluate('!document.querySelector("#jadwal .schedule-filter-note")'),'filter reset');
  assert.equal(await evaluate('document.querySelector("#jadwal .schedule-clash")?.textContent'),'Pengajar bentrok','Admin sees a teacher clash as a labelled warning');
  assert.equal(await evaluate('document.querySelector("#jadwal a[href^=\\"/jadwal-kbm\\"]")?.getAttribute("href")'),'/jadwal-kbm?periodId=period-1','Print link keeps the semester');
  await evaluate('document.querySelector("button[aria-label^=\\"Ubah jadwal Senin 15:30\\"]").click()');
  await until(()=>evaluate('document.querySelector("#schedule-form")?.closest("dialog")?.open && [...document.querySelectorAll("#schedule-form select")].some(s=>s.value==="g1")'),'schedule drawer keeps the assigned teacher');
  assert.equal(await evaluate('!!document.querySelector("#schedule-form .schedule-delete")'),true,'Hapus sits in the edit form of a grid card');
  await evaluate('document.querySelector("#schedule-form .drawer-close").click()');
  await until(()=>evaluate('!document.querySelector("#schedule-form").closest("dialog").open'),'schedule drawer closes');
  // A new class lesson ticks one or more classes (grouped by angkatan), and each ticked class gets its own teacher.
  await evaluate('document.querySelector("#jadwal button.records-add").click()');
  await until(()=>evaluate('document.querySelector("#schedule-form")?.closest("dialog")?.open && !!document.querySelector("#schedule-form .schedule-class-picker input[type=checkbox]")'),'new lesson shows the class checkboxes');
  assert.equal(await evaluate('!!document.querySelector("#schedule-form .schedule-teacher-picker")'),false,'No teacher choice before a class is ticked');
  await evaluate('document.querySelector("#schedule-form .schedule-class-picker input[type=checkbox]").click()');
  await until(()=>evaluate('[...document.querySelectorAll("#schedule-form .schedule-teacher-picker option")].some(o=>o.value==="g1")'),'a ticked class offers its own teachers');
  assert.equal(await evaluate('(()=>{const s=document.querySelector("#schedule-form .schedule-teacher-picker select");const opts=[...s.options].filter(o=>o.value);return opts.length!==1||s.value===opts[0].value})()'),true,'a class with one guru gets that guru');
  await evaluate('document.querySelector("#schedule-form .schedule-class-picker input[type=checkbox]").click()');
  await until(()=>evaluate('!document.querySelector("#schedule-form .schedule-teacher-picker")'),'unticking removes its teacher choice');
  await evaluate('document.querySelector("#schedule-form .drawer-close").click()');
  await until(()=>evaluate('!document.querySelector("#schedule-form").closest("dialog").open'),'new lesson drawer closes without changes');
  await checkDiscard({evaluate,until,setAccept:value=>acceptNavigation=value,dialogCount:()=>dialogs});
  assert.deepEqual(failures,[]); assert.deepEqual(browserErrors,[]);
  await writeFile(join(output,'contrast.json'),JSON.stringify(contrastResults,null,2));
  console.log('PASS: dashboard and workspace layouts, role access, student search/filter/reset/history, contextual empty states, report stale-result feedback, audit, password validation, drawer, unsaved draft Back/Forward, retry, pagination, zoom, per-role academic flows, mutation form guards, official PDF and CSV/Excel downloads. All APIs intercepted; no database used.');
  await send('Browser.close');
} finally { socket?.close(); await stopChrome(chrome); }
