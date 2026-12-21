import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { classReportPrint } from '#lib/server/report-cards.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  const classId = url.searchParams.get('classId'), periodId = url.searchParams.get('periodId');
  if (!classId || !periodId) error(400, 'Pilih kelas dan semester.');
  try {
    const printout = await classReportPrint(db, locals.user.id, classId, periodId);
    setHeaders({ 'cache-control': 'private, no-store' });
    return { printout };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
