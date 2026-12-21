import { db } from '#lib/server/db.ts';
import { verifyReportCard } from '#lib/server/report-cards.ts';
import type { PageServerLoad } from './$types';

// Public: no session. The token is the only key, so it never leaves through caches, search engines or the Referer header.
export const load: PageServerLoad = async ({ params, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' });
  return { result: await verifyReportCard(db, params.token) };
};
