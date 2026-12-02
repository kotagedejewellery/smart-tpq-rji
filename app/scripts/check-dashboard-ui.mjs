// Browser regression check using installed Chrome and Node's built-in CDP transport.
// Run with DASHBOARD_TEST_URL=http://127.0.0.1:5174 and CHROME_PATH if needed.
import assert from 'node:assert/strict';
import { startChrome } from './chrome-startup.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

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
  let role = 'admin', initialFailure = false, dashboardFailure = false, populated = false, holdResponse = null, noScores = false;
  let dashboardRequests = 0, lastQuery, dialogs = 0, acceptNavigation = false;
  const failures = [], browserErrors = [];
  const className = 'Kelas Al Quran tingkat lanjutan dengan nama yang panjang untuk pemeriksaan tampilan';
  const classes = () => populated ? [{ id: 'class-1', name: className }] : [];
  const summary = offset => ({ sessions: populated ? 4 : 0, records: populated ? 10 : 0, hadir: populated && !noScores ? 8 : 0, izin: populated ? 1 : 0, sakit: populated ? 1 : 0, alpa: populated && noScores ? 8 : 0, lancar: populated && !noScores ? 6 : 0,
    attendancePercent: populated ? noScores ? 0 : 80 : null, fluencyPercent: populated && !noScores ? 75 : null, offset,
    trend: Array.from({ length: 5 }, (_, i) => ({ week: i+1, records: populated && i===0 ? 10 : 0, attendancePercent: populated && i===0 ? 80 : null, fluencyPercent: populated && i===0 ? 75 : null })),
    classes: populated ? [{ id: 'class-1', name: className, records: 10, hadir: 8, lancar: 6, attendancePercent: 80, fluencyPercent: 75 }] : [], hasMore: populated && offset === 0 });
  socket.onmessage = async ({ data }) => {
    const event = JSON.parse(data);
    if (event.id) {
      const task = pending.get(event.id); pending.delete(event.id);
      if (event.error) task?.reject(Error(event.error.message)); else task?.resolve(event.result);
    } else if (event.method === 'Page.javascriptDialogOpening') {
      dialogs++;
      await send('Page.handleJavaScriptDialog', { accept: acceptNavigation });
    } else if (event.method === 'Runtime.exceptionThrown') browserErrors.push(event.params.exceptionDetails.text);
    else if (event.method === 'Fetch.requestPaused') {
      const { requestId, request } = event.params;
      try {
        const url = new URL(request.url);
        let body = [], status = 200;
        if (url.pathname.startsWith('/akses')) body = { type: 'data', nodes: [null, { type: 'data', data: [{ id: 1, name: 2, role: 3 }, 'ui-test', `Pengguna Uji ${role}`, role], uses: {} }] };
        else if (url.pathname === '/api/auth/sign-in/email') body = {};
        else if (url.pathname === '/api/dashboard') {
          dashboardRequests++; lastQuery = url.searchParams;
          await holdResponse;
          status = dashboardFailure ? 503 : 200;
          body = summary(Number(url.searchParams.get('offset')));
        } else if (url.pathname === '/api/classes') { body = classes(); status = initialFailure ? 503 : 200; }
        else if (url.pathname === '/api/lessons') body = [{ id:'lesson-1', date:'2026-12-02', number:1, state:'draft' }];
        else if (url.pathname === '/api/lessons/lesson-1') body = { id:'lesson-1', classId:'class-1', date:'2026-12-02', number:1, state:'draft', version:1, entries:[{studentId:'s1',name:'Santri Uji',nis:'TEST',attendance:null,jilid:null,page:null,fluency:null,note:null}] };
        else if (url.pathname === '/api/students') body = populated ? [{ id: 's1', nis: 'TEST-1', name: 'Santri Uji', active: true, className }] : [];
        else if (url.pathname === '/api/accounts') body = [{ id: 'g1', name: 'Guru Uji', role: 'guru', enabled: true }];
        else if (!['/api/periods','/api/access-links','/api/lessons'].includes(url.pathname)) failures.push(`Unexpected API: ${url.pathname}`);
        await send('Fetch.fulfillRequest', { requestId, responseCode: status, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)+'\n').toString('base64') });
      } catch (error) { failures.push(error.message); }
    }
  };
  socket.onclose = () => { for (const task of pending.values()) task.method === 'Browser.close' ? task.resolve() : task.reject(Error('Chrome closed')); pending.clear(); };
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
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
    await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,modifiers,windowsVirtualKeyCode});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,modifiers,windowsVirtualKeyCode});
  };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Fetch.enable',{patterns:[{urlPattern:`${origin}/api/*`},{urlPattern:`${origin}/akses*`}]});
  async function login() {
    await send('Page.navigate',{url:`${origin}/login`});
    await until(()=>evaluate('!!document.querySelector(".login-submit") && !document.querySelector(".login-submit").disabled'),'login ready');
    await evaluate(`document.querySelector('#email').value='test@example.test';document.querySelector('#email').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#password').value='synthetic-password';document.querySelector('#password').dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('form').requestSubmit()`);
    await until(()=>evaluate('!!document.querySelector(".access-shell") && !document.querySelector(".dashboard-loading")'),'dashboard ready');
  }
  const submit = () => evaluate('document.querySelector(".dashboard-filters").requestSubmit()');
  const waitResults = () => until(()=>evaluate('!!document.querySelector(".dashboard-result") && document.querySelector(".dashboard-result").getAttribute("aria-busy")==="false"'),'results ready');
  await viewport(1920,1080);
  initialFailure = true; await login();
  assert.equal(await evaluate('!!document.querySelector(".access-overview")'),false,'Failure must not show zero totals');
  assert.match(await evaluate('document.querySelector(".dashboard-error").textContent'),/belum dapat dimuat/);
  await screenshot('initial-error.png');
  initialFailure = false;
  await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  assert.match(await evaluate('document.querySelector(".dashboard-empty").textContent'),/menambahkan kelas/);
  assert.equal(await evaluate('!!document.querySelector(".trend-panel")'),false,'Empty state has no empty chart');
  await checkContrast('.dashboard-empty a.primary');
  await screenshot('admin-empty.png');
  populated = true; await login(); await waitResults();
  assert.equal(await evaluate('document.querySelector(".access-overview").textContent.includes("Pertemuan")'),false);
  assert.match(await evaluate('document.querySelector(".dashboard-metrics").textContent'),/80%/);
  for (const selector of ['.dashboard-panel h2','.dashboard-panel .muted','.dashboard-filters label','.dashboard-filters input','.dashboard-filters select','.dashboard-filters button','.dashboard-metrics dt','.dashboard-metrics dd','.attendance-breakdown','.dashboard-status','.dashboard-panel th','.dashboard-panel td','.navigation-group .side-caption','.sidebar nav a.active']) await checkContrast(selector);
  await checkContrast('.dashboard-filters input','borderTopColor',3);
  await evaluate('document.querySelector(".dashboard-filters input").focus()');
  await key('Tab');
  assert.equal(await evaluate('(()=>{const s=getComputedStyle(document.activeElement);return s.outlineStyle!=="none"&&parseFloat(s.outlineWidth)>=3})()'),true,'Keyboard focus outline visible');
  await checkContrast(':focus','outlineColor',3);
  assert.equal(await evaluate('[...document.querySelectorAll(".dashboard-classes a")].every(e=>e.getBoundingClientRect().height>=44)'),true,'Report links meet touch size');
  for (const [width,height] of [[1920,1080],[1366,900],[768,1024],[390,844],[320,700]]) {
    await viewport(width,height); await pause(100);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,`No page overflow ${width}`);
    const gap = await evaluate('(()=>{const m=document.querySelector(".dashboard-page").getBoundingClientRect(),a=document.querySelector(".main-area").getBoundingClientRect();return Math.abs(m.left-a.left)+Math.abs(m.right-a.right)})()');
    assert.ok(gap<2,`Dashboard fills workspace ${width}`);
    assert.equal(await evaluate('[...document.querySelectorAll(".dashboard-filters input,.dashboard-filters select,.dashboard-filters button")].every(e=>e.getBoundingClientRect().height>=44)'),true);
    await screenshot(`populated-${width}.png`);
  }
  await viewport(390,400);
  for (const selector of ['.dashboard-filters input','.dashboard-filters select','.dashboard-filters button','.dashboard-explainer summary','.dashboard-classes a']) {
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
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Daftar santri"'),'navigation');
  assert.equal(await evaluate('document.querySelector(".main-area").inert'),false);
  await evaluate('history.back()');
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'history back');
  await viewport(1366,900);
  await evaluate('document.querySelector(".dashboard-filters input").value="2025-02";document.querySelector(".dashboard-filters input").dispatchEvent(new Event("input",{bubbles:true}))');
  assert.equal(await evaluate('!!document.querySelector(".filter-pending")'),true);
  const oldHeading = await evaluate('document.querySelector(".dashboard-result>h3").textContent');
  let release;
  holdResponse = new Promise(resolve=>{release=resolve;});
  const before = dashboardRequests;
  await submit(); await submit();
  await until(()=>dashboardRequests===before+1,'one pending request');
  assert.equal(await evaluate('document.querySelector(".dashboard-result").getAttribute("aria-busy")'),'true');
  assert.equal(await evaluate('document.querySelector(".dashboard-filters button").disabled'),true);
  assert.equal(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),oldHeading);
  await screenshot('pending.png');
  dashboardFailure=true; release(); holdResponse=null;
  await waitResults();
  assert.match(await evaluate('document.querySelector(".dashboard-error").textContent'),/Hasil terakhir/);
  assert.equal(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),oldHeading);
  await screenshot('refresh-error.png');
  dashboardFailure=false; await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  assert.match(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),/Februari 2025/);
  assert.equal(await evaluate('!!document.querySelector(".filter-pending")'),false);
  await evaluate('document.querySelector(".dashboard-filters input").value="2024-01";document.querySelector(".dashboard-filters input").dispatchEvent(new Event("input",{bubbles:true}));[...document.querySelectorAll(".dashboard-classes button")].find(b=>b.textContent==="Berikutnya").click()');
  await waitResults(); assert.equal(lastQuery.get('date'),'2025-02-01','Pagination uses applied month'); assert.equal(lastQuery.get('offset'),'50');
  await evaluate('[...document.querySelectorAll(".dashboard-classes button")].find(b=>b.textContent==="Sebelumnya").click()');
  await waitResults();
  await evaluate('document.querySelector(".dashboard-filters select").value="class-1";document.querySelector(".dashboard-filters select").dispatchEvent(new Event("change",{bubbles:true}))');
  dashboardFailure=true;
  await evaluate('[...document.querySelectorAll(".dashboard-classes button")].find(b=>b.textContent==="Berikutnya").click()');
  await waitResults();
  const failedQuery = Object.fromEntries(lastQuery);
  assert.equal(failedQuery.offset,'50');
  dashboardFailure=false;
  await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  assert.deepEqual(Object.fromEntries(lastQuery),failedQuery,'Retry repeats failed pagination, not draft filters');
  assert.equal(await evaluate('document.querySelector(".dashboard-filters input").value'),'2024-01','Retry preserves unapplied filter');
  assert.equal(await evaluate('document.querySelector(".dashboard-filters select").value'),'class-1','Retry preserves unapplied class');
  await evaluate('document.querySelector(".dashboard-filters select").value="class-1";document.querySelector(".dashboard-filters select").dispatchEvent(new Event("change",{bubbles:true}))');
  await submit(); await waitResults(); assert.equal(lastQuery.get('classId'),'class-1');
  assert.match(await evaluate('document.querySelector(".dashboard-result>h3").textContent'),new RegExp(className));
  noScores = true; await submit(); await waitResults();
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".dashboard-metrics dd")].map(e=>e.textContent)'),['4','0%','—'],'Zero attendance differs from missing fluency');
  noScores = false; await submit(); await waitResults();
  const links = await evaluate('[...document.querySelectorAll(".sidebar nav a")].map(a=>a.getAttribute("href"))');
  for (const href of links) {
    await evaluate(`document.querySelector('nav a[href="${href}"]').click()`);
    await until(()=>evaluate(`document.querySelector('nav a[href="${href}"]').getAttribute('aria-current')==='page'`),`Navigate ${href}`);
    assert.ok(await evaluate('document.querySelector(".access-heading h1").textContent.length>0'));
  }
  await evaluate(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'return dashboard');
  await evaluate('location.hash="#pembelajaran"');
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Pembelajaran"'),'native hash navigation');
  await evaluate(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'return from native hash');
  await evaluate(`document.querySelector('nav a[href="#pembelajaran"]').click()`);
  await until(()=>evaluate('document.querySelector(".access-heading h1").textContent==="Pembelajaran"'),'lesson view');
  await evaluate(`{const e=document.querySelector('#pembelajaran > label select');e.value='class-1';e.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await until(()=>evaluate(`!!document.querySelector('#pembelajaran option[value="lesson-1"]')`),'lesson list');
  await evaluate(`{const e=document.querySelector('#pembelajaran option[value="lesson-1"]').closest('select');e.value='lesson-1';e.dispatchEvent(new Event('change',{bubbles:true}));}`);
  await until(()=>evaluate('!!document.querySelector(".lesson-fields input")'),'lesson inputs');
  await evaluate(`{const e=document.querySelector('.lesson-fields input');e.value='Jilid edit';e.dispatchEvent(new Event('input',{bubbles:true}));}`);
  async function checkCancelledNavigation(action) {
    const beforeDialogs=dialogs;
    await evaluate(action);
    await until(()=>dialogs===beforeDialogs+1,'unsaved changes confirmation');
    await until(()=>evaluate('location.hash==="#pembelajaran"'),'cancelled navigation restored');
    assert.equal(await evaluate('location.hash'),'#pembelajaran','Cancelled navigation preserves URL');
    assert.equal(await evaluate('document.querySelector(".access-heading h1").textContent'),'Pembelajaran');
    assert.equal(await evaluate('document.querySelector(".lesson-fields input").value'),'Jilid edit');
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
  await until(()=>dialogs===beforeDialogs+1,'forward confirmation');
  await until(()=>evaluate('location.hash==="#ringkasan"'),'cancelled forward restored');
  assert.equal(await evaluate('location.hash'),'#ringkasan','Cancelled forward keeps history position');
  acceptNavigation=true;
  await evaluate('history.forward()');
  await until(()=>evaluate('location.hash==="#pembelajaran" && document.querySelector(".access-heading h1").textContent==="Pembelajaran"'),'confirmed forward');
  await evaluate(`document.querySelector('nav a[href="#ringkasan"]').click()`);
  await until(()=>evaluate('!!document.querySelector(".dashboard-page")'),'confirmed menu link');
  // The form stays mounted: confirming a view switch never discards its draft.
  assert.equal(await evaluate('document.querySelector(".lesson-fields input").value'),'Jilid edit');
  await send('Emulation.setCPUThrottlingRate',{rate:1});
  await evaluate('document.documentElement.style.zoom="2"'); await viewport(683,450);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,'200% CSS zoom reflows');
  await screenshot('zoom.png'); await evaluate('document.documentElement.style.zoom=""');
  for (const nextRole of ['guru','wali']) {
    role=nextRole; populated=false; await viewport(390,844); await login(); await waitResults();
    assert.equal(await evaluate(`!!document.querySelector('nav a[href="#akun-akses"]')`),false,'Admin actions hidden');
    assert.match(await evaluate('document.querySelector(".dashboard-empty").textContent'),role==='guru'?/ditugaskan/:/terhubung/);
    assert.equal(await evaluate('!!document.querySelector(".dashboard-filters select")'),role!=='wali');
    await screenshot(`${role}-empty.png`);
    populated=true; await login(); await waitResults();
    assert.equal(await evaluate('!!document.querySelector(".dashboard-classes table")'),role!=='wali');
    await screenshot(`${role}-populated.png`);
  }
  dashboardFailure=true; await login();
  assert.equal(await evaluate('!!document.querySelector(".dashboard-result")'),false,'Initial summary failure has no fake results');
  assert.equal(await evaluate('!!document.querySelector(".dashboard-error button")'),true);
  dashboardFailure=false; await evaluate('document.querySelector(".dashboard-error button").click()'); await waitResults();
  assert.deepEqual(failures,[]); assert.deepEqual(browserErrors,[]);
  await writeFile(join(output,'contrast.json'),JSON.stringify(contrastResults,null,2));
  console.log('PASS: dashboard layouts, roles, data states, filters, exact failed-request retry, pagination, drawer, unsaved draft cancel/confirm with menu and Back/Forward, and zoom. All APIs intercepted; no database used.');
  await send('Browser.close');
} finally { socket?.close(); chrome?.kill(); }
