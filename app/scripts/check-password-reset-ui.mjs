// Browser regression check for the forgot-password and new-password pages.
// Run against a local dev server started with RESEND_API_KEY and EMAIL_FROM set (any value);
// auth responses are intercepted, so no email is sent and no database is used.
import assert from 'node:assert/strict';
import { startChrome, stopChrome } from './chrome-startup.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const origin = process.env.LOGIN_TEST_URL || 'http://127.0.0.1:5174';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(origin).hostname), 'Use a local test server.');
const output = resolve(process.env.LOGIN_TEST_OUTPUT || '../.impeccable/review/password-reset');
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
  const requests = [];
  let reply = { status: 200, body: { status: true } };
  const failures = [];
  socket.onmessage = async ({ data }) => {
    const event = JSON.parse(data);
    if (event.id) {
      const task = pending.get(event.id); pending.delete(event.id);
      if (event.error) task?.reject(Error(event.error.message)); else task?.resolve(event.result);
    } else if (event.method === 'Fetch.requestPaused') {
      const { requestId, request } = event.params;
      try {
        const path = new URL(request.url).pathname;
        if (!['/api/auth/request-password-reset', '/api/auth/reset-password'].includes(path)) failures.push(`Unexpected API request: ${path}`);
        requests.push({ path, body: JSON.parse(request.postData || '{}') });
        await pause(150);
        await send('Fetch.fulfillRequest', { requestId, responseCode: reply.status,
          responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(reply.body)).toString('base64') });
      } catch (error) { failures.push(error.message); }
    }
  };
  socket.onclose = () => { for (const task of pending.values()) task.method === 'Browser.close' ? task.resolve() : task.reject(Error('Chrome connection closed')); pending.clear(); };
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw Error(result.exceptionDetails.text);
    return result.result.value;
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
  const open = async path => {
    await send('Page.navigate', { url: `${origin}${path}` });
    await until(() => evaluate('!!document.querySelector("h1") && !document.querySelector("button[type=submit]")?.disabled'), `hydrated ${path}`);
  };
  const type = (selector, value) => evaluate(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); e.value=${JSON.stringify(value)}; e.dispatchEvent(new Event('input',{bubbles:true})); })()`);
  const submit = () => evaluate('document.querySelector("form").requestSubmit()');
  const fits = width => evaluate(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('input, button:not(.login-inline), .login-back, .login-submit')].every(e => { const r=e.getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth && r.height>=44; })`).then(ok => assert.equal(ok, true, `Controls fit at ${width}`));
  await send('Page.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: `${origin}/api/*` }] });

  // Login links to the email reset when delivery is configured.
  await viewport(1366, 900);
  await send('Page.navigate', { url: `${origin}/login` });
  await until(() => evaluate('!!document.querySelector(".login-support a[href=\'/lupa-kata-sandi\']")'), 'reset link on login');

  // Forgot password: validation, generic success, retry and rate limit.
  await open('/lupa-kata-sandi');
  await submit();
  assert.equal(await evaluate('document.activeElement.id'), 'email');
  assert.match(await evaluate('document.querySelector("#email-error").textContent'), /Masukkan alamat email/);
  assert.equal(requests.length, 0, 'Invalid form must not send a request');
  for (const [width, height, name] of [[1366, 900, 'forgot-desktop.png'], [390, 844, 'forgot-mobile.png'], [320, 640, 'forgot-small.png']]) {
    await viewport(width, height); await fits(width); await screenshot(name);
  }
  await viewport(1366, 900);
  await type('#email', ' Guru@Example.test ');
  await submit();
  await until(() => evaluate('!!document.querySelector(".login-success")'), 'reset requested');
  assert.deepEqual(requests.at(-1), { path: '/api/auth/request-password-reset', body: { email: 'Guru@Example.test', redirectTo: '/atur-ulang-kata-sandi' } });
  assert.equal(await evaluate('document.activeElement.matches(".login-success")'), true, 'Result receives focus');
  assert.match(await evaluate('document.querySelector(".login-success").textContent'), /Guru@Example\.test[\s\S]*1 jam/);
  await screenshot('forgot-sent.png');
  await evaluate('document.querySelector(".login-inline").click()');
  await until(() => evaluate('!!document.querySelector("#email")'), 'form shown again');
  assert.equal(await evaluate('document.querySelector("#email").value'), 'Guru@Example.test', 'Retry keeps the email');
  reply = { status: 429, body: {} };
  await submit();
  await until(() => evaluate('!!document.querySelector(".login-feedback")'), 'rate limit message');
  assert.match(await evaluate('document.querySelector(".login-feedback").textContent'), /Terlalu banyak permintaan/);

  // New password: the token leaves the address bar, fields validate, and the token is sent once.
  reply = { status: 200, body: { status: true } };
  await open('/atur-ulang-kata-sandi?token=synthetic-token');
  assert.equal(await evaluate('location.search'), '', 'Token removed from the address bar');
  assert.equal(await evaluate('document.querySelector("meta[name=referrer]")?.content'), 'no-referrer');
  await type('#new-password', 'short');
  await submit();
  assert.equal(await evaluate('document.activeElement.id'), 'new-password');
  assert.match(await evaluate('document.querySelector("#new-password-error").textContent'), /minimal 8/);
  await type('#new-password', 'Synthetic-new-password-2026!');
  await type('#confirm-password', 'Synthetic-new-password-2027!');
  await submit();
  assert.equal(await evaluate('document.activeElement.id'), 'confirm-password');
  await screenshot('reset-invalid.png');
  for (const [width, height, name] of [[390, 844, 'reset-mobile.png'], [320, 640, 'reset-small.png']]) { await viewport(width, height); await fits(width); await screenshot(name); }
  await viewport(1366, 900);
  const before = requests.length;
  await type('#confirm-password', 'Synthetic-new-password-2026!');
  await submit();
  await until(() => evaluate('!!document.querySelector(".login-success")'), 'password saved');
  assert.equal(requests.length, before + 1);
  assert.deepEqual(requests.at(-1), { path: '/api/auth/reset-password', body: { newPassword: 'Synthetic-new-password-2026!', token: 'synthetic-token' } });
  assert.equal(await evaluate('document.querySelector(".login-submit").getAttribute("href")'), '/login');
  await screenshot('reset-done.png');

  // A used or expired token, reported by the server or by the emailed link's redirect.
  reply = { status: 400, body: { code: 'INVALID_TOKEN', message: 'Invalid token' } };
  await open('/atur-ulang-kata-sandi?token=used-token');
  await type('#new-password', 'Synthetic-new-password-2026!');
  await type('#confirm-password', 'Synthetic-new-password-2026!');
  await submit();
  await until(() => evaluate('!!document.querySelector(".login-feedback[role=alert]")'), 'invalid token');
  assert.equal(await evaluate('document.querySelector(".login-submit").getAttribute("href")'), '/lupa-kata-sandi');
  await send('Page.navigate', { url: `${origin}/atur-ulang-kata-sandi?error=INVALID_TOKEN` });
  await until(() => evaluate('!!document.querySelector(".login-feedback") && !document.querySelector("form")'), 'invalid link without form');
  await screenshot('reset-expired.png');
  assert.deepEqual(failures, []);
  console.log('PASS: login reset link, forgot-password validation/success/retry/429, token removed from URL, new-password validation/success, used and expired links, responsive fit at 1366/390/320.');
  console.log(`Screenshots: ${output}. Auth responses were intercepted; no email or database was used.`);
  await send('Browser.close');
} finally {
  socket?.close();
  await stopChrome(chrome);
}
