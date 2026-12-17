import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { classReportExport } from '#lib/server/lessons.ts';
import { toCsv } from '#lib/operations.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const classId = requiredText(url.searchParams.get('classId'), 'Kelas', 100);
    const date = requiredText(url.searchParams.get('date'), 'Tanggal', 10);
    const period = requiredText(url.searchParams.get('period'), 'Periode', 10);
    const report = await classReportExport(db, locals.user.id, classId, date, period);
    const csv = toCsv([['Kelas', report.className, 'Periode', period, 'Tanggal acuan', date], ['Tanggal', 'Pertemuan', 'NIS', 'Nama', 'Kehadiran', 'Jilid', 'Halaman', 'Kelancaran', 'Adab', 'Catatan'],
      ...report.rows.map(row => [row.date, String(row.number), row.nis, row.name, row.attendance ?? '', row.jilid ?? '', row.page == null ? '' : String(row.page), row.attendance === 'Hadir' ? row.fluency ?? '' : '', row.attendance === 'Hadir' ? row.adab ?? '' : '', row.note ?? ''])]);
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="laporan-${period.toLowerCase()}-${date}.csv"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
