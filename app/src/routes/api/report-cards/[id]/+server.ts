import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { deleteReportDraft, getReportCard, saveReportCard } from '#lib/server/report-cards.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  try { return json(await getReportCard(db, locals.user.id, params.id), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
export const PUT: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url, 16384);
  try { return json(await saveReportCard(db, locals.user.id, params.id, input), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};

export const DELETE: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try { return json(await deleteReportDraft(db, locals.user.id, params.id, input.version), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
