import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => {
  if (!locals.user) error(401, 'Authentication required');
  return json({ id: locals.user.id, name: locals.user.name, email: locals.user.email });
};
