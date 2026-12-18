import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { teacherMonthRecap } from '#lib/server/teacher-records.ts';
import { mudirOn, signaturePlace } from '#lib/server/mudir.ts';
import type { PageServerLoad } from './$types';

// Printable monthly guru recap (admin only).
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  try {
    const recap = await teacherMonthRecap(db, locals.user.id, requiredText(url.searchParams.get('month'), 'Bulan', 7));
    setHeaders({ 'cache-control': 'private, no-store' });
    return { recap, mudirName: (await mudirOn(db))?.name ?? null, signaturePlace: await signaturePlace(db) };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
