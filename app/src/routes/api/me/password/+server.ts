import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { masterInput } from '#lib/server/master-request.ts';
import { changeOwnPassword } from '#lib/server/password.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request, url }) => {
  if (!locals.user || !locals.session) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await changeOwnPassword(db, locals.user.id, locals.session.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
