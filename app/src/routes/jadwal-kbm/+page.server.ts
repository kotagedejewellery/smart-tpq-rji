import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { getSchedule } from '#lib/server/schedule.ts';
import { mudirOn, signaturePlace } from '#lib/server/mudir.ts';
import type { PageServerLoad } from './$types';

// Admin and guru (checked in schedule.ts); without periodId, the semester running today.
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  try {
    const schedule = await getSchedule(db, locals.user.id, url.searchParams.get('periodId'));
    if (!schedule.period) error(404, 'Semester tidak ditemukan.');
    setHeaders({ 'cache-control': 'private, no-store' });
    return { schedule, mudirName: (await mudirOn(db))?.name ?? null, signaturePlace: await signaturePlace(db) };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
