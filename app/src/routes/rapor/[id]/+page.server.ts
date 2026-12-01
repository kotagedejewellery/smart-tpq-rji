import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { getReportCard } from '#lib/server/report-cards.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  try {
    const report = await getReportCard(db, locals.user.id, params.id);
    if (report.state !== 'approved') error(403, 'Rapor belum disahkan.');
    setHeaders({ 'cache-control': 'private, no-store' });
    return { report };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
