import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { createHolidays, holidayCalendar } from '#lib/server/holidays.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await holidayCalendar(db, locals.user.id, url.searchParams.get('periodId')), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
// Up to 60 holidays at once (the SKB days of a semester), so the body may be larger than one record.
export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 16384);
  return masterResponse(() => createHolidays(db, locals.user!.id, input));
};
