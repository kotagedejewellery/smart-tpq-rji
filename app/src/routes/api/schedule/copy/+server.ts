import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import { copySchedule } from '#lib/server/schedule.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  return masterResponse(() => copySchedule(db, locals.user!.id, input));
};
