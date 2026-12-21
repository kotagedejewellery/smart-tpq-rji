import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { applyPromotion, promotionPlan } from '#lib/server/promotion.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = { periodId: url.searchParams.get('periodId') ?? undefined, startsOn: url.searchParams.get('startsOn') ?? undefined };
  try { return json(await promotionPlan(db, locals.user.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
// Every santri of the TPQ may be listed at once (up to 2000 moves), so the body may be large.
export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 524288);
  return masterResponse(() => applyPromotion(db, locals.user!.id, input));
};
