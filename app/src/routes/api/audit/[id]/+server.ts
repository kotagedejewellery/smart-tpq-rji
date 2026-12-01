import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { lessonCorrectionDetail } from '#lib/server/audit.ts';
import { MasterError } from '#lib/server/master.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await lessonCorrectionDetail(db, locals.user.id, params.id), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
