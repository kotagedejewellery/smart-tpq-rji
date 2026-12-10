import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { importProfiles } from '#lib/server/student-profile-import.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

// Admin only (checked in importProfiles). Body: { csv, confirmed }; confirmed !== true returns a preview.
export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 1_000_000);
  return masterResponse(() => importProfiles(db, locals.user!.id, input));
};
