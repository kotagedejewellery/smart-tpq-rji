import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { tpqRecap } from '#lib/server/tpq-recap.ts';
import { tpqRecapWorkbook } from '#lib/server/report-excel.ts';
import { recapFile, recapLabel, type TpqRecap } from '#lib/tpq-recap-format.ts';
import type { RequestHandler } from './$types';

// Rekap TPQ (admin only): ?kind=Pekanan|Bulanan&date=YYYY-MM-DD or ?kind=Semester&periodId=…, as JSON or &format=excel.
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  try {
    const recap = await tpqRecap(db, locals.user.id, { kind: url.searchParams.get('kind'), date: url.searchParams.get('date'), periodId: url.searchParams.get('periodId') }) as TpqRecap;
    if (url.searchParams.get('format') !== 'excel') return json(recap, { headers: { 'cache-control': 'private, no-store' } });
    const buffer = await tpqRecapWorkbook(recap, recapLabel(recap));
    return new Response(new Uint8Array(buffer), { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="${recapFile(recap)}.xlsx"`, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  } catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
