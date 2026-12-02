import { dev } from '$app/env';
import { redirect } from '@sveltejs/kit';

export const load = () => {
  if (!dev) redirect(303, '/login');
};
