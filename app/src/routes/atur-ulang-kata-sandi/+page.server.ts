import type { PageServerLoad } from './$types';

// The token travels in the query string: never cache the page or leak it as a referrer.
export const load: PageServerLoad = ({ setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
};
