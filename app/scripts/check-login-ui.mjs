// Browser regression check using installed Chrome and Node's built-in CDP transport.
// Run with LOGIN_TEST_URL=http://127.0.0.1:5174 and CHROME_PATH if needed.
import assert from 'node:assert/strict';
import { startChrome, stopChrome } from './chrome-startup.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const origin = process.env.LOGIN_TEST_URL || 'http://127.0.0.1:5174';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(origin).hostname), 'Use a local test server.');
const output = resolve(process.env.LOGIN_TEST_OUTPUT || '../.impeccable/review');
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
  let responseStatus = 401, requests = 0, destinationRequested = false, passwordCleared = false;
  let acceptSession = false;
  let pendingResponse = null, timeoutResponse = false;
  const failures = [];
  socket.onmessage = async ({ data }) => {
    const event = JSON.parse(data);
    if (event.id) {
      const task = pending.get(event.id); pending.delete(event.id);
      if (event.error) task?.reject(Error(event.error.message)); else task?.resolve(event.result);
    } else if (event.method === 'Fetch.requestPaused') {
      const { requestId, request } = event.params;
      try {
        if (request.url.includes('/api/auth/sign-in/email')) {
          requests++;
          const abortedByTest = timeoutResponse;
          await (pendingResponse || pause(250));
          if (abortedByTest) return; // Browser already cancelled this intercepted request.
          if (responseStatus === 0) await send('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' });
          else await send('Fetch.fulfillRequest', { requestId, responseCode: responseStatus,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from('{}').toString('base64') });
        } else if (new URL(request.url).pathname.startsWith('/akses')) {
          destinationRequested = true;
          passwordCleared = await evaluate('document.querySelector("#password")?.value === ""');
          // Isolate the login UI from the database and authenticated destination.
          await send('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(JSON.stringify(acceptSession
              ? { type: 'data', nodes: [null, { type: 'data', data: [{ id: 1, name: 2, role: 3 }, 'ui-test', 'Wali Uji', 'wali'], uses: {} }] }
              : { type: 'redirect', location: '/login' }) + '\n').toString('base64') });
        } else {
          const path = new URL(request.url).pathname;
          const body = path === '/api/dashboard'
            ? { sessions: 0, records: 0, hadir: 0, izin: 0, sakit: 0, alpa: 0, lancar: 0, attendancePercent: null, fluencyPercent: null, trend: [], classes: [], hasMore: false }
            : path === '/api/schedule' ? { period: null, slots: [] } // Wali dashboard "Hari ini" reads the Jadwal KBM.
            : [];
          if (!['/api/dashboard', '/api/classes', '/api/students', '/api/periods', '/api/schedule'].includes(path)) failures.push(`Unexpected API request: ${path}`);
          await send('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)).toString('base64') });
        }
      } catch (error) { failures.push(error.message); }
    }
  };
  socket.onclose = event => {
    for (const task of pending.values()) {
      if (task.method === 'Browser.close') task.resolve();
      else task.reject(Error(`Chrome connection closed: ${event.code} ${event.reason}`));
    }
    pending.clear();
  };
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const contrast = (a,b) => {
    const luminance = color => { const rgb=color.match(/\d+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}); return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722; };
    const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  };
  const measurements = [];
  async function checkContrast(state, selector, property = 'color', minimum = 4.5, pseudo = null) {
    const colors = await evaluate(`(() => {
      const el=document.querySelector(${JSON.stringify(selector)}),style=getComputedStyle(el,${JSON.stringify(pseudo)});
      let p=${property === 'outlineColor' ? 'el.parentElement' : 'el'};
      if(el.matches('.login-reveal') && (${property === 'outlineColor'} || style.backgroundColor==='rgba(0, 0, 0, 0)')) p=document.querySelector('#password');
      while(p&&getComputedStyle(p).backgroundColor==='rgba(0, 0, 0, 0)')p=p.parentElement;
      return [style[${JSON.stringify(property)}],getComputedStyle(p).backgroundColor];
    })()`);
    const ratio = contrast(...colors);
    measurements.push({ state, selector, property, ratio: Number(ratio.toFixed(2)), minimum });
    assert.ok(ratio >= minimum, `${state} ${selector} ${property} contrast ${ratio.toFixed(2)} < ${minimum}`);
  }
  async function hover(selector) {
    const point = await evaluate(`(() => {const el=document.querySelector(${JSON.stringify(selector)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
  }
  await send('Page.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: `${origin}/api/*` }, { urlPattern: `${origin}/akses*` }] });
  const load = async () => {
    await send('Page.navigate', { url: `${origin}/login` });
    await until(() => evaluate('!!document.querySelector("button[type=submit]") && !document.querySelector("button[type=submit]").disabled'), 'hydrated login');
  };
  const viewport = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const screenshot = async name => {
    await evaluate('window.scrollTo(0,0)');
    const { cssContentSize } = await send('Page.getLayoutMetrics');
    const bounds = await evaluate('({width:innerWidth,height:innerHeight})');
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: Math.max(bounds.width, cssContentSize.width), height: Math.max(bounds.height, cssContentSize.height), scale: 1 } });
    await writeFile(join(output, name), Buffer.from(shot.data, 'base64'));
  };
  await viewport(1366, 900);
  await load();
  await evaluate('document.querySelector(".login-logo").decode()');
  assert.equal(await evaluate('document.querySelector(".login-logo").naturalWidth'),248,'Official logo loads');
  assert.equal(await evaluate('document.querySelector(".login-logo").closest(".login-form-panel")!==null'),true,'Logo is on the light form surface');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".login-logo")).backgroundColor'),'rgba(0, 0, 0, 0)','Logo has no background plate');
  assert.equal(await evaluate('(async()=>{const image=document.querySelector(".login-logo"),canvas=document.createElement("canvas");canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;const ctx=canvas.getContext("2d");ctx.drawImage(image,0,0);return ctx.getImageData(0,0,1,1).data[3];})()'),0,'Source logo corner is transparent');

  await evaluate('(async()=>{const image=new Image();image.src=document.querySelector("link[rel=icon]").href;await image.decode();if(image.naturalWidth!==98||image.naturalHeight!==98)throw Error("Favicon must be square");})()');
  assert.equal(await evaluate('(async()=>{const image=new Image();image.src=document.querySelector("link[rel=icon]").href;await image.decode();const c=document.createElement("canvas");c.width=c.height=98;const ctx=c.getContext("2d");ctx.drawImage(image,0,0);return ctx.getImageData(1,49,1,1).data[3];})()'),0,'Favicon has no white plate');

  for (const selector of ['.login-story h2','.login-story p','.login-identity strong','.login-intro-footer span','.login-intro-footer p','#login-title','.login-description','.login-field label','.login-support h2','.login-support p','.login-support a','.login-submit','.login-reveal','.login-footer','#email','#password']) await checkContrast('normal', selector);
  for (const selector of ['#email','#password']) {
    await checkContrast('normal', selector, 'borderTopColor', 3);
    await checkContrast('placeholder', selector, 'color', 4.5, '::placeholder');
  }
  const normalButton = await evaluate('getComputedStyle(document.querySelector(".login-submit")).backgroundColor');
  const normalToggle = await evaluate('getComputedStyle(document.querySelector(".login-reveal")).backgroundColor');
  await hover('.login-submit');
  await checkContrast('hover', '.login-submit');
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".login-submit")).backgroundColor'), normalButton, 'Button hover is distinct');
  await hover('.login-reveal');
  await checkContrast('hover', '.login-reveal');
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".login-reveal")).backgroundColor'), normalToggle, 'Toggle hover is distinct');
  await hover('#email');
  await checkContrast('hover', '#email', 'borderTopColor', 3);
  await hover('#password');
  await checkContrast('hover', '#password', 'borderTopColor', 3);
  const normalUnderline = await evaluate('getComputedStyle(document.querySelector(".login-support a")).textDecorationThickness');
  await hover('.login-support a');
  await checkContrast('hover', '.login-support a');
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".login-support a")).textDecorationThickness'), normalUnderline, 'Help hover is distinct');
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
  for (const [width, height, name] of [[320,700,'small'], [390,844,'mobile'], [768,1024,'tablet'], [1366,900,'desktop'], [1920,1080,'user-1920']]) {
    await viewport(width, height); await pause(100);
    await evaluate('window.scrollTo(0,0)');
    const layout = await evaluate(`(() => {const l=document.querySelector('.login-layout').getBoundingClientRect(),i=document.querySelector('.login-intro').getBoundingClientRect(),p=document.querySelector('.login-form-panel').getBoundingClientRect(),f=document.querySelector('.login-form-content').getBoundingClientRect();return {left:l.left,top:l.top,right:l.right,width:l.width,height:l.height,introWidth:i.width,introHeight:i.height,panelLeft:p.left,panelTop:p.top,panelHeight:p.height,formWidth:f.width,footerInside:!!document.querySelector('.login-form-panel .login-footer')};})()`);
    assert.equal(layout.left, 0, `No outer left margin at ${width}`);
    assert.equal(layout.top, 0, `No outer top margin at ${width}`);
    assert.ok(layout.right >= width-17 && layout.right <= width, `Layout fills viewport width at ${width}`);
    assert.ok(layout.height >= height && layout.formWidth <= 481, `Full-height layout and readable form at ${width}`);
    assert.equal(layout.footerInside, true, 'Footer belongs to the white panel');
    if (width > 900) {
      assert.ok(Math.abs(layout.introWidth/layout.width-.45)<.001, 'Desktop split is 45/55');
      assert.equal(layout.panelTop, 0, 'Desktop panels share top edge');
      assert.equal(layout.introHeight, layout.panelHeight, 'Desktop panels share bottom edge');
    } else {
      assert.equal(layout.panelLeft, 0, 'Mobile panel has no outer side margin');
      assert.equal(layout.panelTop, layout.introHeight, 'Stacked panels have no outside gap');
    }
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, `No horizontal overflow at ${width}`);
    assert.equal(await evaluate('[...document.querySelectorAll("input, button, .login-support a")].every(e => { const r=e.getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.height>=44; })'), true, `Controls fit at ${width}`);
    await screenshot(`${name}.png`);
  }
  await viewport(683, 450);
  await evaluate('document.documentElement.style.zoom="2"');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, '200% CSS zoom reflow');
  await screenshot('zoom.png');
  await evaluate('document.documentElement.style.zoom=""');
  await viewport(390, 400);
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, 'Short viewport fits');
  for (const selector of ['#email', '#password', '.login-reveal', '.login-submit', '.login-support a']) {
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);
    assert.equal(await evaluate(`(() => { const el=document.querySelector(${JSON.stringify(selector)}),r=el.getBoundingClientRect();return r.top>=0 && r.bottom<=innerHeight && el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)); })()`), true, `Short viewport: ${selector} visible and unobstructed after scroll`);
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).focus()`);
    assert.equal(await evaluate(`document.activeElement.matches(${JSON.stringify(selector)})`), true, `Short viewport: ${selector} receives focus`);
  }
  await screenshot('short-viewport.png');
  await viewport(1366,900);
  await evaluate('document.querySelector("form").requestSubmit()');
  assert.equal(await evaluate('document.activeElement.id'), 'email');
  assert.equal(await evaluate('!!document.querySelector("#email-error") && !!document.querySelector("#password-error")'), true);
  for(const selector of ['#email','#password']) await checkContrast('invalid', selector, 'borderTopColor', 3);
  for(const selector of ['#email-error','#password-error']) await checkContrast('invalid', selector);
  await checkContrast('keyboard-focus', '#email', 'outlineColor', 3);
  await screenshot('invalid.png');
  assert.equal(requests, 0, 'Invalid form must not send request');
  const fill = async (email = 'tester@example.test', password = 'synthetic-test-password') => {
    await evaluate(`(() => { const e=document.querySelector('#email'),p=document.querySelector('#password'); e.value=${JSON.stringify(email)};e.dispatchEvent(new Event('input',{bubbles:true}));p.value=${JSON.stringify(password)};p.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  };
  await fill('invalid');
  await evaluate('document.querySelector("form").requestSubmit()');
  assert.match(await evaluate('document.querySelector("#email-error").textContent'), /valid/);
  await fill();
  await evaluate('document.querySelector(".login-reveal").click()');
  assert.equal(await evaluate('document.querySelector("#password").type'), 'text');
  assert.match(await evaluate('document.querySelector(".login-reveal").ariaLabel'), /Sembunyikan/);
  await evaluate('document.querySelector(".login-reveal").click()');
  assert.equal(await evaluate('document.querySelector("#password").type'), 'password');
  await evaluate('document.querySelector("#password").dispatchEvent(new KeyboardEvent("keydown",{key:"A",modifierCapsLock:true,bubbles:true}))');
  assert.equal(await evaluate('!!document.querySelector("#caps-lock")'), true);
  await checkContrast('caps-lock', '#caps-lock');
  await evaluate('document.querySelector("#email").focus()');
  for (const expected of ['password', 'login-reveal', 'login-submit']) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    assert.equal(await evaluate(`document.activeElement.id || document.activeElement.className.split(' ')[0]`), expected);
    const selector = expected === 'password' ? '#password' : `.${expected}`;
    assert.notEqual(await evaluate('getComputedStyle(document.activeElement).outlineStyle'), 'none', `Focus visible: ${expected}`);
    await checkContrast('keyboard-focus', selector, 'outlineColor', 3);
  }
  assert.notEqual(await evaluate('getComputedStyle(document.activeElement).outlineStyle'), 'none');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate('document.activeElement.matches(".login-support a")'), true);
  assert.notEqual(await evaluate('getComputedStyle(document.activeElement).outlineStyle'), 'none');
  await checkContrast('keyboard-focus', '.login-support a', 'outlineColor', 3);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', modifiers: 8, windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', modifiers: 8, windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', modifiers: 8, windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', modifiers: 8, windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate('document.activeElement.classList.contains("login-reveal")'), true, 'Shift+Tab reaches password toggle');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  assert.equal(await evaluate('document.querySelector("#password").type'), 'text', 'Keyboard toggle works');
  await evaluate('document.querySelector(".login-reveal").click()');
  await evaluate('document.querySelector("#password").focus()');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await until(() => requests===1 && evaluate('!document.querySelector("button[type=submit]").disabled'), 'Enter submits form');
  for (const [status, text] of [[401,'tidak dapat diverifikasi'],[429,'Terlalu banyak'],[503,'gangguan'],[0,'Periksa koneksi']]) {
    responseStatus = status;
    const before = requests;
    let releaseResponse;
    pendingResponse = new Promise(resolve => { releaseResponse = resolve; });
    await evaluate('document.querySelector("form").requestSubmit();document.querySelector("form").requestSubmit()');
    assert.equal(await evaluate('document.querySelector("form").getAttribute("aria-busy")'), 'true');
    assert.equal(await evaluate('document.querySelector("button[type=submit]").disabled'), true);
    await checkContrast('loading-disabled', '.login-submit');
    await checkContrast('loading-readonly', '#email');
    await checkContrast('loading-readonly', '#password');
    await checkContrast('loading', '.login-reveal');
    assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".login-submit")).backgroundColor'), normalButton, 'Loading button is distinct');
    await until(() => requests === before+1, 'Pending sign-in request');
    releaseResponse();
    pendingResponse = null;
    await until(() => evaluate('!document.querySelector("button[type=submit]").disabled'), `response ${status}`);
    assert.equal(requests, before+1, 'Duplicate submission blocked');
    assert.match(await evaluate('document.querySelector("[role=alert]").textContent'), new RegExp(text));
    assert.equal(await evaluate('document.querySelector("#password").value'), 'synthetic-test-password');
    await checkContrast(`error-${status}`, '.login-feedback p');
    await checkContrast(`error-${status}`, '.login-feedback svg', 'color', 3);
  }
  responseStatus=401;
  let releaseTimeout; timeoutResponse=true;
  pendingResponse=new Promise(resolve=>releaseTimeout=resolve);
  await evaluate('window.__timeoutOriginal=window.setTimeout;window.setTimeout=(fn,ms,...args)=>window.__timeoutOriginal(fn,ms===30000?200:ms,...args)');
  await evaluate('document.querySelector("form").requestSubmit()');
  await until(()=>evaluate('document.querySelector(".login-feedback")?.textContent.includes("Waktu tunggu habis")'),'login bounded timeout');
  assert.equal(await evaluate('document.querySelector("#password").value'),'synthetic-test-password','Timeout preserves password for retry');
  assert.equal(await evaluate('document.querySelector("button[type=submit]").disabled'),false,'Timeout releases pending state');
  await evaluate('window.setTimeout=window.__timeoutOriginal');
  releaseTimeout(); pendingResponse=null; timeoutResponse=false;
  await screenshot('error.png');
  assert.equal(await evaluate('document.querySelector(".login-site-link").href'), 'https://riyadhuljannah.id/');
  assert.equal(await evaluate('document.querySelector("#email").autocomplete'), 'username');
  assert.equal(await evaluate('document.querySelector("#password").autocomplete'), 'current-password');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  responseStatus=200;
  await evaluate('document.querySelector("form").requestSubmit()');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".login-spinner")).animationName'), 'none');
  await until(() => destinationRequested && passwordCleared, 'Successful login clears password and requests /akses');
  await until(() => evaluate('location.pathname === "/login" && document.querySelector("form")?.getAttribute("aria-busy") === "false"'), 'Session rejection returns to login');
  assert.equal(await evaluate('document.querySelector("#email").readOnly || document.querySelector("#password").readOnly'), false, 'Session rejection must unlock login');
  assert.match(await evaluate('document.querySelector("[role=alert]").textContent'), /Sesi masuk belum dapat digunakan/);
  assert.equal(await evaluate('document.querySelector("#email").value'), 'tester@example.test');
  assert.equal(await evaluate('document.querySelector("#password").value'), '');
  assert.equal(await evaluate('document.querySelector("button[type=submit]").disabled'), false);
  await screenshot('session-rejected.png');
  acceptSession = true;
  destinationRequested = false;
  const beforeRetry = requests;
  await fill();
  await evaluate('document.querySelector("form").requestSubmit()');
  await until(() => evaluate('location.pathname === "/akses" && !!document.querySelector(".access-shell") && document.body.textContent.includes("Wali Uji") && document.body.textContent.includes("Ringkasan pembelajaran")'), 'Retry reaches rendered /akses with simulated session');
  assert.equal(requests, beforeRetry+1, 'Retry sends a new login request');
  assert.equal(destinationRequested && passwordCleared, true);
  assert.equal(await evaluate('!!document.querySelector("#login-title")'), false, 'Login form replaced by destination');
  await screenshot('success-destination.png');
  assert.deepEqual(failures, []);
  await writeFile(join(output, 'contrast.json'), JSON.stringify(measurements, null, 2));
  await evaluate(`(() => {const src=document.querySelector('link[rel=icon]').href;document.body.replaceChildren();document.body.style.cssText='margin:0;background:white';for(const background of ['#fff','#17392c']){const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:24px;padding:20px;background:'+background;for(const size of [16,32,48,98]){const image=new Image(size,size);image.src=src;row.append(image);}document.body.append(row);}})()`);
  await evaluate('Promise.all([...document.images].map(image=>image.decode()))');
  await viewport(390,300); await screenshot('favicon-sizes.png');
  console.log('PASS: responsive layouts, zoom, short-viewport reachability, validation, keyboard, password visibility, Caps Lock, pending/duplicate, 401/429/503/network, autofill attributes, help link, reduced motion, session rejection recovery and successful retry to rendered destination.');
  console.log(`Screenshots: ${output}. Auth responses were intercepted; no account or database was used.`);
  await send('Browser.close');
} finally {
  socket?.close();
  await stopChrome(chrome);
}
