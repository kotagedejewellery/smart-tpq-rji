import { describe, expect, it } from 'vitest';
import { masterInput } from './master-request';

const url = new URL('http://localhost:3000/api/classes');
const request = (body: string, origin = url.origin) => new Request(url, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body });
describe('master request boundary', () => {
  it('accepts same-origin JSON and rejects other origins', async () => {
    expect(await masterInput(request('{"name":"Test"}'), url)).toEqual({ name: 'Test' });
    await expect(masterInput(request('{}', 'https://other.example'), url)).rejects.toMatchObject({ status: 403 });
  });
  it('rejects malformed, oversized, and non-object input', async () => {
    await expect(masterInput(request('{'), url)).rejects.toMatchObject({ status: 400 });
    await expect(masterInput(request('[]'), url)).rejects.toMatchObject({ status: 400 });
    await expect(masterInput(request(JSON.stringify({ name: 'x'.repeat(4100) })), url)).rejects.toMatchObject({ status: 413 });
  });
});
