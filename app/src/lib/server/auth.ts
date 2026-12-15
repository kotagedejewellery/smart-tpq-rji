import { randomUUID } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { db } from './db';
import { emailEnabled, passwordResetMail, sendMail } from './email';
import { PASSWORD_MAX, PASSWORD_MIN } from '../password-rules';

const RESET_PREFIX = 'reset-password:';

export const auth = betterAuth({
  baseURL: process.env.ORIGIN,
  secret: process.env.BETTER_AUTH_SECRET,
  database: db,
  emailAndPassword: {
    enabled: true, disableSignUp: true, minPasswordLength: PASSWORD_MIN, maxPasswordLength: PASSWORD_MAX,
    resetPasswordTokenExpiresIn: 3600, revokeSessionsOnPasswordReset: true,
    // Delivery failures are logged without the link so the response stays the same for every address.
    sendResetPassword: async ({ user, url }) => {
      try { await sendMail(passwordResetMail(user.email, user.name, url)); }
      catch (err) { console.error('Password reset email failed:', err instanceof Error ? err.message : 'unknown error'); }
    },
    onPasswordReset: async ({ user }) => {
      await db.query('update user_role set must_change_password=false where user_id=$1', [user.id]);
      await db.query('insert into password_change_audit (id,user_id,method) values ($1,$2,$3)', [randomUUID(), user.id, 'email']);
    }
  },
  databaseHooks: {
    session: { create: { before: async session => {
      const role = await db.query('select enabled from user_role where user_id=$1', [session.userId]);
      return role.rows[0]?.enabled ? undefined : false;
    } } },
    // Reset links go only to enabled teachers and guardians, at most one every two minutes per account.
    // Admins recover through scripts/reset-admin-password.mjs on the server.
    verification: { create: { before: async verification => {
      if (!verification.identifier.startsWith(RESET_PREFIX)) return;
      if (!emailEnabled()) return false;
      const allowed = await db.query(`select 1 from user_role r where r.user_id=$1 and r.enabled and r.role in ('guru','wali')
        and not exists (select 1 from verification v where v.value=r.user_id and v.identifier like 'reset-password:%' and v."createdAt" > now() - interval '2 minutes')`, [verification.value]);
      return allowed.rowCount ? undefined : false;
    } } }
  },
  rateLimit: { enabled: true, customRules: {
    '/sign-in/email': { window: 60, max: 5 },
    '/request-password-reset': { window: 900, max: 5 },
    '/reset-password': { window: 60, max: 5 }
  } }
});
