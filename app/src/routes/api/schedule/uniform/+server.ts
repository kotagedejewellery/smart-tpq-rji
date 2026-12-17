import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput } from '#lib/server/master-request.ts';
import { setUniform } from '#lib/server/schedule.ts';
import type { RequestHandler } from './$types';

export const PUT: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await setUniform(db, locals.user.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
