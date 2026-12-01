import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  setHeaders({ 'cache-control': 'private, no-store' });
  const result = await db.query('select role from user_role where user_id = $1 and enabled', [locals.user.id]);
  return { id: locals.user.id, name: locals.user.name, role: result.rows[0]?.role ?? null };
};
