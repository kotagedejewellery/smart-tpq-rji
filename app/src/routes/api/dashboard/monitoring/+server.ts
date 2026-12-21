import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { adminMonitoring } from '#lib/server/monitoring.ts';
import type { RequestHandler } from './$types';

// Admin "Pemantauan harian" for ?date=YYYY-MM-DD.
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    return json(await adminMonitoring(db, locals.user.id, url.searchParams.get('date')), { headers: { 'cache-control': 'private, no-store' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
