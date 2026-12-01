import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { dashboardSummary } from '#lib/server/lessons.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const date = requiredText(url.searchParams.get('date'), 'Tanggal', 10);
    const classId = url.searchParams.get('classId') ?? '';
    if (classId.length > 100) error(400, 'Kelas tidak valid.');
    const rawOffset = url.searchParams.get('offset') ?? '0';
    if (!/^\d{1,7}$/.test(rawOffset)) error(400, 'Halaman rekap tidak valid.');
    return json(await dashboardSummary(db, locals.user.id, date, classId, Number(rawOffset)), { headers: { 'cache-control': 'private, no-store' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
