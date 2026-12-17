import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { createCohort, listCohorts } from '#lib/server/cohorts.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

// Admin only (checked in cohorts.ts).
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await listCohorts(db, locals.user.id), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  return masterResponse(() => createCohort(db, locals.user!.id, input));
};
