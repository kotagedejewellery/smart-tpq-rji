import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { classReportCards } from '#lib/server/report-cards.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({locals,url}) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const result = await classReportCards(db, locals.user.id, requiredText(url.searchParams.get('classId'),'Kelas',100), requiredText(url.searchParams.get('periodId'),'Periode',100), Number(url.searchParams.get('offset') ?? 0));
    return json(result, {headers:{'cache-control':'private, no-store'}});
  } catch (err) { if (err instanceof MasterError) error(err.status,err.message); throw err; }
};
