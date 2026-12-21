import { building } from '$app/env';
import { json, redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';
import { auth } from '#lib/server/auth.ts';
import { db } from '#lib/server/db.ts';

// Pages anyone may open without a session.
const PUBLIC_PAGES = new Set(['/', '/login', '/lupa-kata-sandi', '/atur-ulang-kata-sandi']);
const CHANGE_PASSWORD_PAGE = '/ganti-kata-sandi';

export const handle: Handle = async ({ event, resolve }) => {
  const path = event.url.pathname;
  // QR verifikasi rapor: anyone holding the printed rapor may check it; the page reads by unguessable token only.
  if (PUBLIC_PAGES.has(path) || path.startsWith('/verifikasi/')) return resolve(event);
  const session = await auth.api.getSession({ headers: event.request.headers });
  const role = session?.user ? await db.query('select enabled, must_change_password from user_role where user_id=$1', [session.user.id]) : null;
  const active = role?.rows[0]?.enabled === true;
  event.locals.user = active ? session!.user : null;
  event.locals.session = active ? session!.session : null;
  event.locals.mustChangePassword = active && role!.rows[0].must_change_password === true;
  // After an admin reset the temporary password only opens the change-password page.
  if (event.locals.mustChangePassword && !path.startsWith('/api/auth/') && path !== '/api/me/password' && path !== CHANGE_PASSWORD_PAGE) {
    if (path.startsWith('/api/')) return json({ message: 'Ganti kata sandi sementara terlebih dahulu.' }, { status: 403 });
    redirect(303, CHANGE_PASSWORD_PAGE);
  }
  return svelteKitHandler({ event, resolve, auth, building });
};
