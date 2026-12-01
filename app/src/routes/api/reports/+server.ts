import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { classReport } from '#lib/server/lessons.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const classId = requiredText(url.searchParams.get('classId'), 'Kelas', 100);
    const date = requiredText(url.searchParams.get('date'), 'Tanggal', 10);
    const period = requiredText(url.searchParams.get('period'), 'Periode', 10);
    const rawOffset = url.searchParams.get('offset') ?? '0';
    if (!/^\d{1,7}$/.test(rawOffset)) error(400, 'Halaman laporan tidak valid.');
    return json(await classReport(db, locals.user.id, classId, date, period, Number(rawOffset)), { headers: { 'cache-control': 'private, no-store' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
