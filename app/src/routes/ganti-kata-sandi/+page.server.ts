import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Only users holding a temporary password set by an admin stay here.
export const load: PageServerLoad = ({ locals, setHeaders }) => {
  if (!locals.user) redirect(303, '/login');
  if (!locals.mustChangePassword) redirect(303, '/akses');
  setHeaders({ 'cache-control': 'private, no-store' });
  return { name: locals.user.name };
};
