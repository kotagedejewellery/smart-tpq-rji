import { afterEach, expect, test, vi } from 'vitest';
import { uiRequest } from './ui-request.ts';
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
test.each([401, 403, 409, 429, 503])('keeps status %s and safe recovery', async status => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"message":"Konflik versi"}', {status})));
  await expect(uiRequest('/api/test', {method:'POST'})).rejects.toMatchObject({status, uncertain:status >= 500});
});
test('403 from the application shows the server reason', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"message":"Origin tidak diizinkan."}', {status:403, headers:{'content-type':'application/json'}})));
  await expect(uiRequest('/api/test', {method:'POST'})).rejects.toMatchObject({status:403, message:expect.stringContaining('Origin tidak diizinkan')});
});
test('403 without an application reason is reported as blocked before the application', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Forbidden</html>', {status:403, headers:{'content-type':'text/html'}})));
  const error = await uiRequest('/api/test', {method:'POST'}).catch(err => err);
  expect(error).toMatchObject({status:403, uncertain:false});
  expect(error.message).toContain('diblokir sebelum diproses aplikasi');
  expect(error.message).not.toContain('Forbidden');
});
test('network failure never claims a mutation failed or retries it', async () => {
  const fetch = vi.fn(async () => { throw new TypeError('offline'); }); vi.stubGlobal('fetch', fetch);
  await expect(uiRequest('/api/test', {method:'POST'})).rejects.toMatchObject({uncertain:true, message:expect.stringContaining('belum dapat dipastikan')});
  expect(fetch).toHaveBeenCalledTimes(1);
});
test('deadline also covers a stalled response body', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn(async (_url, init) => ({ok:true, blob:() => new Promise((_resolve, reject) => init.signal.addEventListener('abort', () => reject(new Error('aborted'))))})));
  const result = expect(uiRequest('/api/test', {}, 100)).rejects.toMatchObject({uncertain:false, message:expect.stringContaining('Waktu tunggu')});
  await vi.advanceTimersByTimeAsync(100); await result;
});
test('keeps download headers and content', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('csv', {headers:{'content-disposition':'attachment; filename="santri.csv"'}})));
  const response = await uiRequest('/api/test'); expect(await response.text()).toBe('csv');
  expect(response.headers.get('content-disposition')).toContain('santri.csv');
});
