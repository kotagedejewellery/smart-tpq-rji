import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { teacherHistory } from '#lib/server/teachers.ts';
import { MasterError } from '#lib/server/master.ts';
import type { RequestHandler } from './$types';

// Admin only (checked in teachers.ts).
export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await teacherHistory(db, locals.user.id, params.id), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
