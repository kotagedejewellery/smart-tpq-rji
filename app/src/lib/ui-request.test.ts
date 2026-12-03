import { afterEach, expect, test, vi } from 'vitest';
import { uiRequest } from './ui-request.ts';
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
test.each([401, 403, 409, 429, 503])('keeps status %s and safe recovery', async status => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"message":"Konflik versi"}', {status})));
  await expect(uiRequest('/api/test', {method:'POST'})).rejects.toMatchObject({status, uncertain:status >= 500});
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
