import { APIError, createAuthMiddleware } from 'better-auth/api';
import { type BetterAuthPlugin } from 'better-auth/types';

import { authEnv } from '@/envs/auth';

import { EMAIL_NOT_ALLOWED_CODE } from '../constants';
import { getRequestSession } from './request-session';

const CHANGE_EMAIL_PATH = '/change-email';
const PRE_DISPATCH_EMAIL_PATHS = new Set([
  '/email-otp/send-verification-otp',
  '/sign-in/magic-link',
]);

/**
 * Parse comma-separated email whitelist string into lowercased array.
 */
function parseAllowedEmails(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Check if email is allowed based on whitelist (case-insensitive).
 * Supports full email (user@example.com) or domain (example.com).
 */
export function isEmailAllowed(email: string): boolean {
  const allowedList = parseAllowedEmails(authEnv.AUTH_ALLOWED_EMAILS);
  if (allowedList.length === 0) return true;

  const normalizedEmail = email.trim().toLowerCase();
  const atIndex = normalizedEmail.indexOf('@');
  if (atIndex === -1) return false;
  const domain = normalizedEmail.slice(atIndex + 1);

  return allowedList.some((item) => {
    // Full email match
    if (item.includes('@')) return item === normalizedEmail;
    // Domain match
    return item === domain;
  });
}

const createNotAllowedError = () =>
  new APIError('FORBIDDEN', {
    code: EMAIL_NOT_ALLOWED_CODE,
    message: EMAIL_NOT_ALLOWED_CODE,
  });

/**
 * Better Auth plugin to restrict accounts to whitelisted emails/domains.
 *
 * - Creating a user (email sign-up, SSO, OTP, magic link) goes through `user.create.before`.
 * - Magic-link and OTP dispatch (`/sign-in/magic-link`, `/email-otp/send-verification-otp`) are
 *   checked before Better Auth sends mail so unwhitelisted addresses cannot burn email quota.
 * - Changing an email is checked twice: `/change-email` rejects the request up front, so the
 *   settings page can say why instead of sending a verification email that leads nowhere, and
 *   `user.update.before` stops any other path (verification link, admin update) that writes a
 *   new address.
 */
export const emailWhitelist = (): BetterAuthPlugin => ({
  hooks: {
    before: [
      {
        handler: createAuthMiddleware(async (ctx) => {
          const email = ctx.body?.email;
          if (typeof email !== 'string') return;

          if (!isEmailAllowed(email)) throw createNotAllowedError();
        }),
        matcher: (ctx) => Boolean(ctx.path && PRE_DISPATCH_EMAIL_PATHS.has(ctx.path)),
      },
      {
        handler: createAuthMiddleware(async (ctx) => {
          const newEmail = ctx.body?.newEmail;
          if (typeof newEmail !== 'string') return;

          // Answer only signed-in requesters; anonymous ones get the endpoint's 401.
          if (!(await getRequestSession(ctx))) return;

          if (!isEmailAllowed(newEmail)) throw createNotAllowedError();
        }),
        matcher: (ctx) => ctx.path === CHANGE_EMAIL_PATH,
      },
    ],
  },
  id: 'email-whitelist',
  init() {
    return {
      options: {
        databaseHooks: {
          user: {
            create: {
              before: async (user) => {
                if (!user.email) return { data: user };

                if (!isEmailAllowed(user.email)) throw createNotAllowedError();

                return { data: user };
              },
            },
            update: {
              before: async (data) => {
                // Most updates (name, avatar, verification flags) do not touch the email.
                if (typeof data.email !== 'string') return { data };

                if (!isEmailAllowed(data.email)) throw createNotAllowedError();

                return { data };
              },
            },
          },
        },
      },
    };
  },
});
