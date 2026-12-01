import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { studentProgressExport } from '#lib/server/lessons.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  try {
    const period = requiredText(url.searchParams.get('period'), 'Periode', 10);
    const date = period === 'Semua' ? '' : requiredText(url.searchParams.get('date'), 'Tanggal', 10);
    const report = await studentProgressExport(db, locals.user.id, params.id, date, period);
    setHeaders({ 'cache-control': 'private, no-store' });
    return { report, period, date };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
