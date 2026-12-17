import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { studentProgressExport } from '#lib/server/lessons.ts';
import { studentProgressWorkbook } from '#lib/server/report-excel.ts';
import { toCsv } from '#lib/operations.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const studentId = requiredText(url.searchParams.get('studentId'), 'Santri', 100);
    const period = requiredText(url.searchParams.get('period'), 'Periode', 10);
    const date = period === 'Semua' ? '' : requiredText(url.searchParams.get('date'), 'Tanggal', 10);
    const format = url.searchParams.get('format');
    if (format !== 'csv' && format !== 'excel') error(400, 'Format tidak valid.');
    const report = await studentProgressExport(db, locals.user.id, studentId, date, period);
    const headers = { 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' };
    if (format === 'excel') {
      const buffer = await studentProgressWorkbook(report.rows, report.name, report.nis, period, date);
      return new Response(new Uint8Array(buffer), { headers: { ...headers, 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': 'attachment; filename="perkembangan-santri.xlsx"' } });
    }
    const csv = toCsv([['Santri', report.name, 'NIS', report.nis, 'Periode', period, 'Tanggal acuan', date], ['Tanggal', 'Pertemuan', 'Kelas', 'Kehadiran', 'Jilid', 'Halaman', 'Kelancaran', 'Adab', 'Catatan'],
      ...report.rows.map(row => [row.date, String(row.number), row.className, row.attendance ?? '', row.attendance === 'Hadir' ? row.jilid ?? '' : '', row.attendance === 'Hadir' && row.page != null ? String(row.page) : '', row.attendance === 'Hadir' ? row.fluency ?? '' : '', row.attendance === 'Hadir' ? row.adab ?? '' : '', row.note ?? ''])]);
    return new Response(csv, { headers: { ...headers, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="perkembangan-santri.csv"' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
