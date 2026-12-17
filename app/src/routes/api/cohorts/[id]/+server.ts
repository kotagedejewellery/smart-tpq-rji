import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { deleteCohort, updateCohort } from '#lib/server/cohorts.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const PATCH: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await updateCohort(db, locals.user.id, params.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};

// The empty JSON body still passes masterInput, which enforces the same-origin check for this destructive request.
export const DELETE: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  await masterInput(request, url);
  try { return json(await deleteCohort(db, locals.user.id, params.id), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
