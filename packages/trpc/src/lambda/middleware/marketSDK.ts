import { MARKET_AUTH_REQUIRED_MESSAGE } from '@lobechat/desktop-bridge';

import { isTrustedClientEnabled, type TrustedClientUserInfo } from '@/libs/trusted-client';
import { MarketService } from '@/server/services/market';

import { trpc } from '../init';

interface ContextWithMarketUserInfo {
  marketAccessToken?: string;
  marketUserInfo?: TrustedClientUserInfo;
}

/**
 * Middleware that initializes MarketService with proper authentication.
 * This requires marketUserInfo middleware to be applied first.
 *
 * Provides:
 * - ctx.marketSDK: MarketSDK instance for backward compatibility
 * - ctx.marketService: MarketService instance (recommended)
 */
export const marketSDK = trpc.middleware(async (opts) => {
  const ctx = opts.ctx as ContextWithMarketUserInfo;

  // Initialize MarketService with authentication
  const marketService = new MarketService({
    accessToken: ctx.marketAccessToken,
    userInfo: ctx.marketUserInfo,
  });

  return opts.next({
    ctx: {
      marketSDK: marketService.market, // Backward compatibility
      marketService, // New recommended way
    },
  });
});

/**
 * Middleware that requires authentication for Market API access.
 * It should be used after marketUserInfo and marketSDK middlewares.
 *
 * When trusted client is enabled, server-side trust tokens authenticate requests.
 * Otherwise, a Market OAuth accessToken is required — local `marketUserInfo` alone
 * cannot authenticate to Market APIs and would cause upstream 401 -> 500 errors.
 * Throws UNAUTHORIZED with MARKET_AUTH_REQUIRED_MESSAGE so responseMeta does not
 * emit X-Auth-Required (which would falsely prompt LobeHub re-login).
 */
export const requireMarketAuth = trpc.middleware(async (opts) => {
  // If trusted client is enabled, skip authentication check
  if (isTrustedClientEnabled()) {
    return opts.next();
  }

  const ctx = opts.ctx as ContextWithMarketUserInfo;

  if (!ctx.marketAccessToken) {
    const { TRPCError } = await import('@trpc/server');
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: MARKET_AUTH_REQUIRED_MESSAGE,
    });
  }

  return opts.next();
});
