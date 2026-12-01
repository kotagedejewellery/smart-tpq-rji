import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { listStudents } from '#lib/server/students.ts';
import { createStudent } from '#lib/server/master.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.user) error(401, 'Authentication required');
  const students = await listStudents(db, locals.user.id);
  return json(students, { headers: { 'cache-control': 'private, no-store' } });
};

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  return masterResponse(() => createStudent(db, locals.user!.id, input));
};
