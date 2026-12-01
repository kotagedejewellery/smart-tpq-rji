import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { studentHistoryImport } from '#lib/server/history-import.ts';
import { masterInput, masterResponse } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 2_900_000);
  return masterResponse(() => studentHistoryImport(db, locals.user!.id, input));
};
