import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import { signaturePlace, updateSignaturePlace } from '#lib/server/mudir.ts';
import type { RequestHandler } from './$types';

// Identity of the TPQ: the place on printed documents. Anyone signed in may read it; admins change it (checked in mudir.ts).
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) error(401, 'Authentication required');
  return json({ place: await signaturePlace(db) }, { headers: { 'cache-control': 'private, no-store' } });
};

export const PUT: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  return masterResponse(() => updateSignaturePlace(db, locals.user!.id, input));
};
