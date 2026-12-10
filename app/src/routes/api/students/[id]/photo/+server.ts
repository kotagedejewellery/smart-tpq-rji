import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput } from '#lib/server/master-request.ts';
import { deletePhoto, MAX_PHOTO_BYTES, readPhoto, savePhoto } from '#lib/server/student-profile.ts';
import type { RequestHandler } from './$types';

const fail = (err: unknown): never => { if (err instanceof MasterError) error(err.status, err.message); throw err; };
const noStore = { 'cache-control': 'private, no-store' };

// Served only through this access-checked route, never as a public file.
export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const photo = await readPhoto(db, locals.user.id, params.id);
    return new Response(new Uint8Array(photo.content), { headers: { ...noStore, 'content-type': photo.mimeType, 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
  } catch (err) { return fail(err); }
};

// Raw image body, already resized and re-encoded by the browser.
export const PUT: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  if (request.headers.get('origin') !== url.origin) error(403, 'Origin tidak diizinkan.');
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
  if (type !== 'image/jpeg' && type !== 'image/webp') error(415, 'Foto harus berformat JPEG atau WebP.');
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_PHOTO_BYTES) error(413, 'Foto terlalu besar; batas 300 KB.');
  const chunks: Uint8Array[] = []; let size = 0;
  const reader = request.body?.getReader();
  if (reader) {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_PHOTO_BYTES) { await reader.cancel(); error(413, 'Foto terlalu besar; batas 300 KB.'); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return json(await savePhoto(db, locals.user.id, params.id, bytes, type), { headers: noStore }); }
  catch (err) { return fail(err); }
};

// The empty JSON body passes masterInput, which enforces the same-origin check for this destructive request.
export const DELETE: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  await masterInput(request, url);
  try { return json(await deletePhoto(db, locals.user.id, params.id), { headers: noStore }); }
  catch (err) { return fail(err); }
};
