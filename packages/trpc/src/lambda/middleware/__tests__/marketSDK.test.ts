// @vitest-environment node
import { MARKET_AUTH_REQUIRED_MESSAGE } from '@lobechat/desktop-bridge';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createCallerFactory } from '@/libs/trpc/lambda';
import { trpc } from '@/libs/trpc/lambda/init';

import { requireMarketAuth } from '../marketSDK';

const { mockIsTrustedClientEnabled } = vi.hoisted(() => ({
  mockIsTrustedClientEnabled: vi.fn(),
}));

vi.mock('@/libs/trusted-client', () => ({
  isTrustedClientEnabled: mockIsTrustedClientEnabled,
}));

const testRouter = trpc.router({
  protected: trpc.procedure.use(requireMarketAuth).query(() => 'ok'),
});

const createCaller = createCallerFactory(testRouter);

describe('requireMarketAuth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsTrustedClientEnabled.mockReturnValue(false);
  });

  it('allows requests when trusted client is enabled without a Market access token', async () => {
    mockIsTrustedClientEnabled.mockReturnValue(true);
    const caller = createCaller({
      marketUserInfo: { email: 'user@example.com', userId: 'user-1' },
    } as any);

    await expect(caller.protected()).resolves.toBe('ok');
  });

  it('allows requests with a Market access token when trusted client is disabled', async () => {
    const caller = createCaller({
      marketAccessToken: 'market-oidc-token',
      marketUserInfo: { email: 'user@example.com', userId: 'user-1' },
    } as any);

    await expect(caller.protected()).resolves.toBe('ok');
  });

  it('rejects with UNAUTHORIZED + MARKET_AUTH_REQUIRED_MESSAGE when trusted client is disabled and only marketUserInfo is present', async () => {
    const caller = createCaller({
      marketUserInfo: { email: 'user@example.com', userId: 'user-1' },
    } as any);

    await expect(caller.protected()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      message: MARKET_AUTH_REQUIRED_MESSAGE,
    });
    await expect(caller.protected()).rejects.toBeInstanceOf(TRPCError);
  });

  it('rejects with UNAUTHORIZED + MARKET_AUTH_REQUIRED_MESSAGE when neither auth method is present', async () => {
    const caller = createCaller({} as any);

    await expect(caller.protected()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      message: MARKET_AUTH_REQUIRED_MESSAGE,
    });
  });
});
