import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import { setAttendanceMonth } from '#lib/server/teacher-records.ts';
import type { RequestHandler } from './$types';

// Admin only (checked in teacher-records.ts). Body: { month: 'YYYY-MM', open: boolean }.
export const PUT: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  return masterResponse(() => setAttendanceMonth(db, locals.user!.id, input));
};
