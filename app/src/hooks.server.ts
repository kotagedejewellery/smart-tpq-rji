import { building } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { auth } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';

export const handle: Handle = async ({ event, resolve }) => {
  // Demo pages contain synthetic data and do not require a database session.
  if (event.url.pathname === '/' || event.url.pathname === '/demo' || event.url.pathname === '/login') return resolve(event);
  const session = await auth.api.getSession({ headers: event.request.headers });
  const enabled = session?.user ? await db.query('select enabled from user_role where user_id=$1', [session.user.id]) : null;
  event.locals.user = enabled?.rows[0]?.enabled ? session!.user : null;
  event.locals.session = enabled?.rows[0]?.enabled ? session!.session : null;
  return svelteKitHandler({ event, resolve, auth, building });
};
