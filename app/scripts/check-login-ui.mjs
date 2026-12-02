// Browser regression check using installed Chrome and Node's built-in CDP transport.
// Run with LOGIN_TEST_URL=http://127.0.0.1:5174 and CHROME_PATH if needed.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const origin = process.env.LOGIN_TEST_URL || 'http://127.0.0.1:5174';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(origin).hostname), 'Use a local test server.');
const output = resolve(process.env.LOGIN_TEST_OUTPUT || '../.impeccable/review');
await mkdir(output, { recursive: true });
const profile = await mkdtemp(join(tmpdir(), 'tpq-login-check-'));
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--disable-background-networking', 'about:blank'
], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
chrome.stderr.on('data', data => { if (process.env.LOGIN_TEST_DEBUG) process.stderr.write(data); });
const pause = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, description) {
  for (let n = 0; n < 100; n++) { if (await fn()) return; await pause(100); }
  throw Error(`Timed out: ${description}`);
}
let socket;
try {
  let port;
  await until(async () => { try { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; return !!port; } catch { return false; } }, 'Chrome startup');
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId = ++id;
    pending.set(requestId, { resolve, reject });
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
  let responseStatus = 401, requests = 0, destinationRequested = false, passwordCleared = false;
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
          await pause(250);
          if (responseStatus === 0) await send('Fetch.failRequest', { requestId, errorReason: 'InternetDisconnected' });
          else await send('Fetch.fulfillRequest', { requestId, responseCode: responseStatus,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from('{}').toString('base64') });
        } else {
          destinationRequested = true;
          passwordCleared = await evaluate('document.querySelector("#password")?.value === ""');
          // Isolate the login UI from the database and authenticated destination.
          await send('Fetch.fulfillRequest', { requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
            body: Buffer.from(JSON.stringify({ type: 'redirect', location: '/login?login-ui-test=success' })).toString('base64') });
        }
      } catch (error) { failures.push(error.message); }
    }
  };
  socket.onclose = event => { for (const task of pending.values()) task.reject(Error(`Chrome connection closed: ${event.code} ${event.reason}`)); pending.clear(); };
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
  };
  await send('Page.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/auth/sign-in/email' }, { urlPattern: '*/akses*' }] });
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
  for (const [width, height, name] of [[320,700,'small'], [390,844,'mobile'], [768,1024,'tablet'], [1366,900,'desktop'], [1920,1080,'user-1920']]) {
    await viewport(width, height); await pause(100);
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
  await viewport(1366,900);
  await evaluate('document.querySelector("form").requestSubmit()');
  assert.equal(await evaluate('document.activeElement.id'), 'email');
  assert.equal(await evaluate('!!document.querySelector("#email-error") && !!document.querySelector("#password-error")'), true);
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
  await evaluate('document.querySelector("#email").focus()');
  for (const expected of ['password', 'login-reveal', 'login-submit']) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    assert.equal(await evaluate(`document.activeElement.id || document.activeElement.className.split(' ')[0]`), expected);
  }
  assert.notEqual(await evaluate('getComputedStyle(document.activeElement).outlineStyle'), 'none');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', modifiers: 8, windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', modifiers: 8, windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate('document.activeElement.classList.contains("login-reveal")'), true, 'Shift+Tab reaches password toggle');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  assert.equal(await evaluate('document.querySelector("#password").type'), 'text', 'Keyboard toggle works');
  await evaluate('document.querySelector(".login-reveal").click()');
  const contrast = (a,b) => {
    const luminance = color => { const rgb=color.match(/\d+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}); return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722; };
    const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
  };
  const colors = await evaluate(`['.login-story p','.login-identity span','.login-description','.login-field label','.login-support a','.login-submit'].map(selector=>{const el=document.querySelector(selector);let p=el;while(p&&getComputedStyle(p).backgroundColor==='rgba(0, 0, 0, 0)')p=p.parentElement;return [selector,getComputedStyle(el).color,getComputedStyle(p).backgroundColor]})`);
  for(const [selector,foreground,background] of colors) assert.ok(contrast(foreground,background)>=4.5, `Text contrast: ${selector}`);
  await evaluate('document.querySelector("#password").focus()');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await until(() => requests===1 && evaluate('!document.querySelector("button[type=submit]").disabled'), 'Enter submits form');
  for (const [status, text] of [[401,'tidak dapat diverifikasi'],[429,'Terlalu banyak'],[503,'gangguan'],[0,'Periksa koneksi']]) {
    responseStatus = status;
    const before = requests;
    await evaluate('document.querySelector("form").requestSubmit();document.querySelector("form").requestSubmit()');
    assert.equal(await evaluate('document.querySelector("form").getAttribute("aria-busy")'), 'true');
    assert.equal(await evaluate('document.querySelector("button[type=submit]").disabled'), true);
    await until(() => evaluate('!document.querySelector("button[type=submit]").disabled'), `response ${status}`);
    assert.equal(requests, before+1, 'Duplicate submission blocked');
    assert.match(await evaluate('document.querySelector("[role=alert]").textContent'), new RegExp(text));
    assert.equal(await evaluate('document.querySelector("#password").value'), 'synthetic-test-password');
  }
  await screenshot('error.png');
  assert.equal(await evaluate('document.querySelector(".login-support a").href'), 'https://riyadhuljannah.id/');
  assert.equal(await evaluate('document.querySelector("#email").autocomplete'), 'username');
  assert.equal(await evaluate('document.querySelector("#password").autocomplete'), 'current-password');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  responseStatus=200;
  await evaluate('document.querySelector("form").requestSubmit()');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".login-spinner")).animationName'), 'none');
  await until(() => destinationRequested && passwordCleared, 'Successful login clears password and requests /akses');
  assert.deepEqual(failures, []);
  console.log('PASS: responsive layouts, zoom, validation, keyboard, password visibility, Caps Lock, pending/duplicate, 401/429/503/network, autofill attributes, help link, reduced motion, mocked success destination.');
  console.log(`Screenshots: ${output}. Auth responses were intercepted; no account or database was used.`);
  await send('Browser.close');
} finally {
  socket?.close();
  chrome.kill();
}
