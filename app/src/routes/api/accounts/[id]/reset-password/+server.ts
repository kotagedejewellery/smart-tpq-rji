import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { resetAccountPassword } from '#lib/server/accounts.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await resetAccountPassword(db, locals.user.id, params.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
