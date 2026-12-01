import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { approveReportCard, returnReportCard, reviseReportCard, submitReportCard } from '#lib/server/report-cards.ts';
import { masterInput } from '#lib/server/master-request.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, request, url, params }) => {
  if (!locals.user) error(401, 'Authentication required');
  const input = await masterInput(request, url);
  try {
    let result;
    if (input.action === 'submit') result = await submitReportCard(db, locals.user.id, params.id, input.version);
    else if (input.action === 'return') result = await returnReportCard(db, locals.user.id, params.id, input.version, input.reason);
    else if (input.action === 'approve') result = await approveReportCard(db, locals.user.id, params.id, input.version);
    else if (input.action === 'revise') result = await reviseReportCard(db, locals.user.id, params.id);
    else error(400, 'Tindakan tidak valid.');
    return json(result, { headers: { 'cache-control': 'private, no-store' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
