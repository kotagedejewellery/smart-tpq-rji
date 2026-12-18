import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { saveWorkSchedule } from '#lib/server/teacher-records.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

// Jam amal: the guru's fixed weekly datang/pulang (admin only).
export const PUT: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await saveWorkSchedule(db, locals.user.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
