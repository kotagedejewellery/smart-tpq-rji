import { error, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { tpqRecap } from '#lib/server/tpq-recap.ts';
import { mudirOn, signaturePlace } from '#lib/server/mudir.ts';
import type { TpqRecap } from '#lib/tpq-recap-format.ts';
import type { PageServerLoad } from './$types';

// Printable Rekap TPQ (admin only), same parameters as /api/recap.
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  try {
    const recap = await tpqRecap(db, locals.user.id, { kind: url.searchParams.get('kind'), date: url.searchParams.get('date'), periodId: url.searchParams.get('periodId') }) as TpqRecap;
    setHeaders({ 'cache-control': 'private, no-store' });
    return { recap, mudirName: (await mudirOn(db))?.name ?? null, signaturePlace: await signaturePlace(db) };
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
