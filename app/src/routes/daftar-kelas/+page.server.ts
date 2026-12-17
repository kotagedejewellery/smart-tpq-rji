import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { classRoster } from '#lib/server/cohorts.ts';
import { MasterError, requiredText } from '#lib/server/master.ts';
import { mudirOn, signaturePlace } from '#lib/server/mudir.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  try {
    const roster = await classRoster(db, locals.user.id, requiredText(url.searchParams.get('classId'), 'Kelas', 100));
    setHeaders({ 'cache-control': 'private, no-store' });
    return { roster, mudirName: (await mudirOn(db))?.name ?? null, signaturePlace: await signaturePlace(db) };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
