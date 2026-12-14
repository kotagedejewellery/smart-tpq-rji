import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { dashboardTasks } from '#lib/server/lessons.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    return json(await dashboardTasks(db, locals.user.id, url.searchParams.get('date')), { headers: { 'cache-control': 'private, no-store' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
