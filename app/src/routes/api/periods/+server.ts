import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { listPeriods, createPeriod } from '#lib/server/periods.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) error(401, 'Authentication required');
  return json(await listPeriods(db, locals.user.id), { headers: { 'cache-control': 'private, no-store' } });
};
export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  return masterResponse(() => createPeriod(db, locals.user!.id, input));
};
