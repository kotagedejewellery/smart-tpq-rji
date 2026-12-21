import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { decideRegistration } from '#lib/server/registrations.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

// Terima, tolak or batal; terima may carry a temporary wali password, which is never stored in the audit.
export const POST: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await decideRegistration(db, locals.user.id, params.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
