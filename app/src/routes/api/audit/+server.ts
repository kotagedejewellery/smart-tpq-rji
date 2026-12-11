import { error, json } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { MasterError } from '#lib/server/master.ts';
import { listAudit } from '#lib/server/audit.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.user) error(401, 'Authentication required');
  const raw = url.searchParams.get('offset') ?? '0';
  if (!/^\d{1,7}$/.test(raw)) error(400, 'Halaman audit tidak valid.');
  try { return json(await listAudit(db, locals.user.id, Number(raw), { category: url.searchParams.get('category') ?? undefined, actor: url.searchParams.get('actor') ?? undefined }), { headers: { 'cache-control': 'private, no-store' } }); }
  catch (err) { if (err instanceof MasterError) error(err.status, err.message); throw err; }
};
