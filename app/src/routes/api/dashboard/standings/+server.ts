import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { classStandings } from '#lib/server/lessons.ts';
import type { RequestHandler } from './$types';

// Dashboard guru: santri terbaik dan terendah per kelas yang diampu.
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await classStandings(db, locals.user.id, requiredText(url.searchParams.get('date'), 'Tanggal', 10)), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
