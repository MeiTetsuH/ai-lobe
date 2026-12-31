// @vitest-environment node
import { ModelRuntime } from '@lobechat/model-runtime';
import { ModelProvider } from 'model-bank';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { initModelRuntimeWithUserPayload } from './index';

const VERCEL_REQUEST_CONTEXT_SYMBOL = Symbol.for('@vercel/request-context');

describe('VercelAIGateway OIDC credential fallback', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    delete (globalThis as Record<symbol, unknown>)[VERCEL_REQUEST_CONTEXT_SYMBOL];
  });

  it('falls back to the per-request Vercel OIDC header token when no API key is configured', () => {
    vi.stubEnv('VERCELAIGATEWAY_API_KEY', '');
    vi.stubEnv('VERCEL_OIDC_TOKEN', 'env-oidc-token');
    (globalThis as Record<symbol, unknown>)[VERCEL_REQUEST_CONTEXT_SYMBOL] = {
      get: () => ({
        headers: {
          'x-vercel-oidc-token': 'req-oidc-token',
        },
      }),
    };

    const createSpy = vi.spyOn(ModelRuntime, 'createProviderRuntime');

    initModelRuntimeWithUserPayload(ModelProvider.VercelAIGateway, {});

    expect(createSpy).toHaveBeenCalledWith(
      ModelProvider.VercelAIGateway,
      expect.objectContaining({ apiKey: 'req-oidc-token' }),
    );
  });

  it('falls back to VERCEL_OIDC_TOKEN when request context has no OIDC header', () => {
    vi.stubEnv('VERCELAIGATEWAY_API_KEY', '');
    vi.stubEnv('VERCEL_OIDC_TOKEN', 'env-oidc-token');

    const createSpy = vi.spyOn(ModelRuntime, 'createProviderRuntime');

    initModelRuntimeWithUserPayload(ModelProvider.VercelAIGateway, {});

    expect(createSpy).toHaveBeenCalledWith(
      ModelProvider.VercelAIGateway,
      expect.objectContaining({ apiKey: 'env-oidc-token' }),
    );
  });

  it('prefers user apiKey and VERCELAIGATEWAY_API_KEY over Vercel OIDC token', () => {
    vi.stubEnv('VERCELAIGATEWAY_API_KEY', 'server-gateway-key');
    vi.stubEnv('VERCEL_OIDC_TOKEN', 'env-oidc-token');

    const createSpy = vi.spyOn(ModelRuntime, 'createProviderRuntime');

    initModelRuntimeWithUserPayload(ModelProvider.VercelAIGateway, {});
    expect(createSpy).toHaveBeenLastCalledWith(
      ModelProvider.VercelAIGateway,
      expect.objectContaining({ apiKey: 'server-gateway-key' }),
    );

    initModelRuntimeWithUserPayload(ModelProvider.VercelAIGateway, {
      apiKey: 'user-gateway-key',
    });
    expect(createSpy).toHaveBeenLastCalledWith(
      ModelProvider.VercelAIGateway,
      expect.objectContaining({ apiKey: 'user-gateway-key' }),
    );
  });

  it('never leaks server Vercel OIDC token when a custom user baseURL is provided', () => {
    vi.stubEnv('VERCELAIGATEWAY_API_KEY', '');
    vi.stubEnv('VERCEL_OIDC_TOKEN', 'env-oidc-token');

    const createSpy = vi.spyOn(ModelRuntime, 'createProviderRuntime');

    expect(() =>
      initModelRuntimeWithUserPayload(ModelProvider.VercelAIGateway, {
        baseURL: 'https://custom-endpoint.example.com/v1',
      }),
    ).toThrow();

    const callOptions = createSpy.mock.calls[0][1] as Record<string, unknown>;
    expect(callOptions.apiKey).toBe('');
    expect(callOptions.baseURL).toBe('https://custom-endpoint.example.com/v1');
  });
});
