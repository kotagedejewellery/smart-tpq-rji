import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { importPlacements } from '#lib/server/cohorts.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

// Admin only. Body: { csv, startsOn, reason?, confirmed }; confirmed !== true returns a preview.
export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 400_000);
  return masterResponse(() => importPlacements(db, locals.user!.id, input));
};
