import { error, json } from '@sveltejs/kit';
import { MasterError } from './master';

export async function masterInput(request: Request, url: URL, maxBytes = 4096): Promise<Record<string, unknown>> {
  if (request.headers.get('origin') !== url.origin) error(403, 'Origin tidak diizinkan.');
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) error(415, 'Gunakan JSON.');
  const length = Number(request.headers.get('content-length'));
  if (Number.isFinite(length) && length > maxBytes) error(413, 'Data terlalu besar.');
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let size = 0, text = '';
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > maxBytes) { await reader.cancel(); error(413, 'Data terlalu besar.'); }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
    } finally { reader.releaseLock(); }
  }
  let input: unknown;
  try { input = JSON.parse(text); } catch { error(400, 'JSON tidak valid.'); }
  if (typeof input !== 'object' || input === null || Array.isArray(input)) error(400, 'Data tidak valid.');
  return input as Record<string, unknown>;
}

export async function masterResponse(action: () => Promise<unknown>) {
  try { return json(await action(), { status: 201, headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
}
