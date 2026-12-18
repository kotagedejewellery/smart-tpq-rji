import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { teacherMonthRecap } from '#lib/server/teacher-records.ts';
import { teacherRecapWorkbook } from '#lib/server/report-excel.ts';
import type { RequestHandler } from './$types';

// Rekap kehadiran semua guru per bulan (admin only), as JSON or an Excel download.
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const recap = await teacherMonthRecap(db, locals.user.id, requiredText(url.searchParams.get('month'), 'Bulan', 7));
    if (url.searchParams.get('format') !== 'excel') return json(recap, { headers: { 'cache-control': 'private, no-store' } });
    const label = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${recap.month}-01T00:00:00Z`));
    const buffer = await teacherRecapWorkbook(recap, label);
    return new Response(new Uint8Array(buffer), { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="rekap-guru-${recap.month}.xlsx"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
