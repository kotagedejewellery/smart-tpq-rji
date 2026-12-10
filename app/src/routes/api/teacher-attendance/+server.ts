import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { deleteTeacherAttendance, teacherAttendance, saveTeacherAttendance } from '#lib/server/teacher-records.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await teacherAttendance(db, locals.user.id, requiredText(url.searchParams.get('teacherId'), 'Guru', 100), requiredText(url.searchParams.get('date'), 'Tanggal', 10)), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
export const PUT: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await saveTeacherAttendance(db, locals.user.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};

export const DELETE: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await deleteTeacherAttendance(db, locals.user.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
