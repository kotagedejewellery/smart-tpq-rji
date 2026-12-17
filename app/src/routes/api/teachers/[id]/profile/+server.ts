import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { getTeacherProfile, updateTeacherProfile } from '#lib/server/teachers.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

async function respond(action: () => Promise<unknown>) {
  try { return json(await action(), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
}

// Admin, or the teacher themself (checked in teachers.ts).
export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  return respond(() => getTeacherProfile(db, locals.user!.id, params.id));
};

export const PUT: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 8192);
  return respond(() => updateTeacherProfile(db, locals.user!.id, params.id, input));
};
