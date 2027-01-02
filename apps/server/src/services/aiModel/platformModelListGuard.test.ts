import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  fetchProviderModelsForRequest,
  filterBatchRemoteModelsForPlatformConfig,
  getExplicitProviderModelListEnvValue,
  hasUserSuppliedProviderCredentials,
} from './platformModelListGuard';

const mockFindById = vi.hoisted(() => vi.fn());
const mockGetUserKeyVaults = vi.hoisted(() => vi.fn());
const mockInitModelRuntimeForRequest = vi.hoisted(() => vi.fn());
const mockGetServerAiProviderConfig = vi.hoisted(() => vi.fn());

vi.mock('@/database/models/aiProvider', () => ({
  AiProviderModel: vi.fn().mockImplementation(function () {
    return {
      findById: mockFindById,
    };
  }),
}));

vi.mock('@/server/modules/KeyVaultsEncrypt', () => ({
  KeyVaultsGateKeeper: {
    getUserKeyVaults: mockGetUserKeyVaults,
  },
}));

vi.mock('@/server/modules/AgentRuntime/llmRelay/oneShot', () => ({
  initModelRuntimeForRequest: mockInitModelRuntimeForRequest,
}));

vi.mock('@/server/globalConfig', () => ({
  getServerAiProviderConfig: mockGetServerAiProviderConfig,
}));

const fakeDb = {} as any;

describe('platformModelListGuard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.OPENAI_MODEL_LIST;
    delete process.env.VERCELAIGATEWAY_MODEL_LIST;
    delete process.env.AWS_BEDROCK_MODEL_LIST;
  });

  afterEach(() => {
    delete process.env.OPENAI_MODEL_LIST;
    delete process.env.VERCELAIGATEWAY_MODEL_LIST;
    delete process.env.AWS_BEDROCK_MODEL_LIST;
  });

  describe('hasUserSuppliedProviderCredentials', () => {
    it('treats empty, null, or whitespace-only keyVaults as platform credentials', () => {
      expect(hasUserSuppliedProviderCredentials(undefined)).toBe(false);
      expect(hasUserSuppliedProviderCredentials(null)).toBe(false);
      expect(hasUserSuppliedProviderCredentials({})).toBe(false);
      expect(
        hasUserSuppliedProviderCredentials({
          apiKey: '   ',
          authType: 'none',
          baseURL: '',
          customHeaders: {},
          region: 'us-east-1',
        }),
      ).toBe(false);
    });

    it('detects user-supplied BYOK API keys, tokens, and custom endpoints', () => {
      expect(hasUserSuppliedProviderCredentials({ apiKey: 'sk-user-key' })).toBe(true);
      expect(hasUserSuppliedProviderCredentials({ baseURL: 'https://proxy.example/v1' })).toBe(
        true,
      );
      expect(
        hasUserSuppliedProviderCredentials({ endpoint: 'https://my-azure.openai.azure.com' }),
      ).toBe(true);
      expect(hasUserSuppliedProviderCredentials({ accessKeyId: 'AKIA...' })).toBe(true);
      expect(hasUserSuppliedProviderCredentials({ baseURLOrAccountID: 'acct-123' })).toBe(true);
    });
  });

  describe('getExplicitProviderModelListEnvValue', () => {
    it('maps provider-specific and standard <PROVIDER>_MODEL_LIST env keys', () => {
      process.env.OPENAI_MODEL_LIST = ' -all,+google/gemini-helium ';
      process.env.AWS_BEDROCK_MODEL_LIST = '-all,+anthropic.claude-sonnet';

      expect(getExplicitProviderModelListEnvValue('openai')).toBe('-all,+google/gemini-helium');
      expect(getExplicitProviderModelListEnvValue('bedrock')).toBe('-all,+anthropic.claude-sonnet');
      expect(getExplicitProviderModelListEnvValue('custom-provider')).toBeUndefined();
    });
  });

  describe('fetchProviderModelsForRequest', () => {
    const serverAllowedList = [
      {
        abilities: { functionCall: true, reasoning: true, vision: true },
        contextWindowTokens: 1_048_576,
        displayName: 'Gemini Helium',
        enabled: true,
        id: 'google/gemini-helium',
        type: 'chat',
      },
      {
        abilities: { functionCall: true, reasoning: true, search: true, vision: true },
        contextWindowTokens: 1_048_576,
        displayName: 'Gemini Neon Latest',
        enabled: true,
        id: '~google/gemini-neon-latest',
        type: 'chat',
      },
      {
        abilities: {},
        contextWindowTokens: 8192,
        displayName: 'Gemini Embedding 2',
        enabled: true,
        id: 'google/gemini-embedding-2',
        type: 'embedding',
      },
    ];

    const upstreamCatalog = [
      { displayName: 'Remote Helium', id: 'google/gemini-helium' },
      { displayName: 'Unusable Opus', id: 'anthropic/claude-opus-5.6' },
      { displayName: 'Unusable Llama', id: 'meta-llama/llama-4-maverick' },
      { displayName: 'Private GPT', id: 'openai/gpt-6.1-sol' },
    ];

    it('restricts remote /v1/models to <PROVIDER>_MODEL_LIST and preserves alias/embedding metadata when caller uses platform credentials', async () => {
      process.env.OPENAI_MODEL_LIST =
        '-all,+google/gemini-helium,+~google/gemini-neon-latest,+google/gemini-embedding-2';
      mockFindById.mockResolvedValue({ id: 'openai', keyVaults: null });
      mockGetServerAiProviderConfig.mockResolvedValue({ serverModelLists: serverAllowedList });
      mockInitModelRuntimeForRequest.mockResolvedValue({
        models: vi.fn().mockResolvedValue(upstreamCatalog),
      });

      const result = await fetchProviderModelsForRequest({
        db: fakeDb,
        provider: 'openai',
        userId: 'user-1',
      });

      expect(result.map((m) => m.id)).toEqual([
        'google/gemini-helium',
        '~google/gemini-neon-latest',
        'google/gemini-embedding-2',
      ]);
      expect(result[0]).toMatchObject({
        contextWindowTokens: 1_048_576,
        displayName: 'Gemini Helium',
        enabled: true,
        functionCall: true,
        id: 'google/gemini-helium',
        reasoning: true,
        type: 'chat',
        vision: true,
      });
      expect(result[1]).toMatchObject({
        displayName: 'Gemini Neon Latest',
        enabled: true,
        functionCall: true,
        id: '~google/gemini-neon-latest',
        reasoning: true,
        search: true,
        vision: true,
      });
      expect(result[2]).toMatchObject({
        contextWindowTokens: 8192,
        displayName: 'Gemini Embedding 2',
        id: 'google/gemini-embedding-2',
        type: 'embedding',
      });
    });

    it('returns unfiltered remote models when caller supplies their own BYOK apiKey', async () => {
      process.env.OPENAI_MODEL_LIST = '-all,+google/gemini-helium';
      mockFindById.mockResolvedValue({ id: 'openai', keyVaults: 'encrypted-payload' });
      mockGetUserKeyVaults.mockResolvedValue({ apiKey: 'sk-user-byok' });
      mockInitModelRuntimeForRequest.mockResolvedValue({
        models: vi.fn().mockResolvedValue(upstreamCatalog),
      });

      const result = await fetchProviderModelsForRequest({
        db: fakeDb,
        provider: 'openai',
        userId: 'user-1',
      });

      expect(result).toEqual(upstreamCatalog);
      expect(mockGetServerAiProviderConfig).not.toHaveBeenCalled();
    });

    it('returns unfiltered remote models without querying DB when <PROVIDER>_MODEL_LIST is unset', async () => {
      mockInitModelRuntimeForRequest.mockResolvedValue({
        models: vi.fn().mockResolvedValue(upstreamCatalog),
      });

      const result = await fetchProviderModelsForRequest({
        db: fakeDb,
        provider: 'openai',
        userId: 'user-1',
      });

      expect(result).toEqual(upstreamCatalog);
      expect(mockFindById).not.toHaveBeenCalled();
    });
  });

  describe('filterBatchRemoteModelsForPlatformConfig', () => {
    it('filters batchUpdateAiModels entries to allowed serverModelLists IDs only for platform-credential callers', async () => {
      process.env.VERCELAIGATEWAY_MODEL_LIST =
        '-all,+deepseek/deepseek-v4.1-flash-1214,+tencent/hy4.1-flash';
      mockFindById.mockResolvedValue(undefined);

      const batch = [
        { id: 'deepseek/deepseek-v4.1-flash-1214' },
        { id: 'anthropic/claude-opus-5.6' },
        { id: 'tencent/hy4.1-flash' },
        { id: 'openai/gpt-6.3-astra' },
      ];

      const filtered = await filterBatchRemoteModelsForPlatformConfig({
        db: fakeDb,
        models: batch,
        provider: 'vercelaigateway',
        serverModelLists: [
          { id: 'deepseek/deepseek-v4.1-flash-1214', type: 'chat' } as any,
          { id: 'tencent/hy4.1-flash', type: 'chat' } as any,
        ],
        userId: 'user-1',
      });

      expect(filtered).toEqual([
        { id: 'deepseek/deepseek-v4.1-flash-1214' },
        { id: 'tencent/hy4.1-flash' },
      ]);
    });
  });
});
