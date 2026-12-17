import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { mudirOn } from '#lib/server/mudir.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  setHeaders({ 'cache-control': 'private, no-store' });
  const result = await db.query('select role from user_role where user_id = $1 and enabled', [locals.user.id]);
  // The mudir in office today is shown to every role in the header and on the dashboard.
  const mudir = await mudirOn(db);
  return { id: locals.user.id, name: locals.user.name, role: result.rows[0]?.role ?? null, mudirName: mudir?.name ?? null };
};
