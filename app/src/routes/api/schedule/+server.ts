import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import { createSlot, getSchedule } from '#lib/server/schedule.ts';
import type { RequestHandler } from './$types';

// Admin and guru read; only admin changes (checked in schedule.ts).
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await getSchedule(db, locals.user.id, url.searchParams.get('periodId')), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  return masterResponse(() => createSlot(db, locals.user!.id, input));
};
