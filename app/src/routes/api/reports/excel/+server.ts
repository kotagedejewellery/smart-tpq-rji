import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { classReportExport } from '#lib/server/lessons.ts';
import { reportWorkbook } from '#lib/server/report-excel.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const classId = requiredText(url.searchParams.get('classId'), 'Kelas', 100);
    const date = requiredText(url.searchParams.get('date'), 'Tanggal', 10);
    const period = requiredText(url.searchParams.get('period'), 'Periode', 10);
    const report = await classReportExport(db, locals.user.id, classId, date, period);
    const buffer = await reportWorkbook(report.rows, report.className, period, date);
    return new Response(new Uint8Array(buffer), { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="laporan-${period.toLowerCase()}-${date}.xlsx"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
