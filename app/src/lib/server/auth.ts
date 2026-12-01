import { betterAuth } from 'better-auth';
import { db } from './db';

export const auth = betterAuth({
  baseURL: process.env.ORIGIN,
  secret: process.env.BETTER_AUTH_SECRET,
  database: db,
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
  databaseHooks: { session: { create: { before: async session => {
    const role = await db.query('select enabled from user_role where user_id=$1', [session.userId]);
    return role.rows[0]?.enabled ? undefined : false;
  } } } },
  rateLimit: { enabled: true, customRules: { '/sign-in/email': { window: 60, max: 5 } } }
});
