import { emailEnabled } from '#lib/server/email.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ resetByEmail: emailEnabled() });
