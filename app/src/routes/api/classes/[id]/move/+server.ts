import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { moveStudents } from '#lib/server/cohorts.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

// Admin only. Body: { studentIds, classId, startsOn, reason? }; moves every selected student or none.
export const POST: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 16_384);
  return masterResponse(() => moveStudents(db, locals.user!.id, params.id, input));
};
