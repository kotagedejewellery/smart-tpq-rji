import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { setTeacherClasses } from '#lib/server/teachers.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

// Admin only (checked in teachers.ts): replaces the classes the teacher teaches.
export const PUT: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 8192);
  try { return json(await setTeacherClasses(db, locals.user.id, params.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
