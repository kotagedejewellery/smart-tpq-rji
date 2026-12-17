import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { classReportExport } from '#lib/server/lessons.ts';
import { mudirOn, signaturePlace } from '#lib/server/mudir.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  try {
    const classId = requiredText(url.searchParams.get('classId'), 'Kelas', 100);
    const date = requiredText(url.searchParams.get('date'), 'Tanggal', 10);
    const period = requiredText(url.searchParams.get('period'), 'Periode', 10);
    const report = await classReportExport(db, locals.user.id, classId, date, period);
    setHeaders({ 'cache-control': 'private, no-store' });
    return { report, period, date, mudirName: (await mudirOn(db))?.name ?? null, signaturePlace: await signaturePlace(db) };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
