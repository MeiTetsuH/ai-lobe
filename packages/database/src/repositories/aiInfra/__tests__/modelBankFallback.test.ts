import type { AiProviderModelListItem, EnabledAiModel } from 'model-bank';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { getTestDB } from '../../../core/getTestDB';
import type { LobeChatDatabase } from '../../../type';
import { AiInfraRepos } from '../index';

const userId = 'test-user-id';

vi.mock('@lobechat/business-model-bank/model-config', async () => {
  const { LOBE_DEFAULT_MODEL_LIST } = await import('model-bank');
  return {
    loadModels: vi.fn().mockResolvedValue(LOBE_DEFAULT_MODEL_LIST),
  };
});

let serverDB: LobeChatDatabase;

beforeAll(async () => {
  serverDB = await getTestDB();
}, 30_000);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AiInfraRepos model-bank fallback for private custom models', () => {
  it('enriches appended custom user models in getEnabledModels when serverModelLists -all omits them while preserving explicit user overrides', async () => {
    const repo = new AiInfraRepos(serverDB, userId, {
      openai: {
        enabled: true,
        serverModelLists: [
          {
            abilities: { functionCall: true, reasoning: true, vision: true },
            contextWindowTokens: 1_048_576,
            displayName: 'Gemini Helium',
            enabled: true,
            id: 'google/gemini-helium',
            type: 'chat',
          },
        ] as any,
      },
    });

    vi.spyOn(repo, 'getAiProviderList').mockResolvedValue([
      { enabled: true, id: 'openai', name: 'OpenAI', sort: 1, source: 'builtin' },
    ]);
    vi.spyOn(repo.aiModelModel, 'getAllModels').mockResolvedValue([
      {
        abilities: {},
        config: null,
        contextWindowTokens: null,
        displayName: null,
        enabled: true,
        id: 'openai/gpt-6.1-sol',
        pricing: null,
        providerId: 'openai',
        releasedAt: null,
        settings: null,
        sort: 2,
        source: 'custom',
        type: 'chat',
      } as unknown as EnabledAiModel,
      {
        abilities: { functionCall: true, search: false },
        config: { chatConfig: { reasoningEffort: 'high' } },
        contextWindowTokens: 272_000,
        displayName: 'Private Terra',
        enabled: true,
        id: 'openai/gpt-5.6-terra',
        pricing: null,
        providerId: 'openai',
        releasedAt: null,
        settings: null,
        sort: 3,
        source: 'custom',
        type: 'chat',
      } as unknown as EnabledAiModel,
      {
        abilities: {},
        config: null,
        contextWindowTokens: null,
        displayName: null,
        enabled: true,
        id: 'gpt-6.1-sol',
        pricing: null,
        providerId: 'openai',
        releasedAt: null,
        settings: null,
        sort: 4,
        source: 'custom',
        type: 'chat',
      } as unknown as EnabledAiModel,
    ]);

    const result = await repo.getEnabledModels();

    const openRouterIdSol = result.find((m) => m.id === 'openai/gpt-6.1-sol');
    expect(openRouterIdSol).toMatchObject({
      abilities: {
        functionCall: true,
        reasoning: true,
        search: true,
        structuredOutput: true,
        vision: true,
      },
      contextWindowTokens: 1_050_000,
      displayName: 'GPT-6.1 Sol',
      enabled: true,
      id: 'openai/gpt-6.1-sol',
      maxOutput: 128_000,
      providerId: 'openai',
      releasedAt: '2026-09-29',
      settings: {
        extendParams: ['textVerbosity'],
        reasoningEffort: { default: 'medium', levels: ['low', 'medium', 'high', 'xhigh', 'max'] },
        searchImpl: 'params',
      },
      sort: 2,
      source: 'custom',
      type: 'chat',
    });
    expect((openRouterIdSol as any)?.isOfficial).toBeUndefined();
    expect(openRouterIdSol?.pricing?.units).toContainEqual(
      expect.objectContaining({ name: 'textInput', strategy: 'tiered' }),
    );

    const overriddenTerra = result.find((m) => m.id === 'openai/gpt-5.6-terra');
    expect(overriddenTerra).toMatchObject({
      abilities: { functionCall: true, search: false },
      config: { chatConfig: { reasoningEffort: 'high' } },
      contextWindowTokens: 272_000,
      displayName: 'Private Terra',
      enabled: true,
      id: 'openai/gpt-5.6-terra',
      providerId: 'openai',
      releasedAt: '2026-07-09',
      settings: {
        extendParams: ['reasoningMode', 'textVerbosity'],
        reasoningEffort: {
          default: 'medium',
          levels: ['none', 'low', 'medium', 'high', 'xhigh', 'max'],
        },
      },
      sort: 3,
      source: 'custom',
      type: 'chat',
    });
    expect(overriddenTerra?.settings?.searchImpl).toBeUndefined();

    const sameProviderSol = result.find((m) => m.id === 'gpt-6.1-sol');
    expect(sameProviderSol).toMatchObject({
      contextWindowTokens: 1_050_000,
      displayName: 'GPT-6.1 Sol',
      enabled: true,
      id: 'gpt-6.1-sol',
      isOfficial: true,
      providerId: 'openai',
      sort: 4,
      source: 'custom',
    });
  });

  it('enriches custom user models in getAiProviderModelList without reviving preference-only shells', async () => {
    const repo = new AiInfraRepos(serverDB, userId, {
      openai: {
        enabled: true,
        serverModelLists: [
          {
            displayName: 'Gemini Helium',
            enabled: true,
            id: 'google/gemini-helium',
            type: 'chat',
          },
        ] as any,
      },
    });

    vi.spyOn(repo.aiModelModel, 'getModelListByProviderId').mockResolvedValue([
      {
        abilities: {},
        config: null,
        contextWindowTokens: null,
        description: null,
        displayName: null,
        enabled: true,
        id: 'openai/gpt-6.1-sol',
        parameters: null,
        pricing: null,
        releasedAt: null,
        settings: null,
        source: 'custom',
        type: 'chat',
      } as unknown as AiProviderModelListItem,
      {
        abilities: { vision: true },
        config: null,
        contextWindowTokens: 512_000,
        description: null,
        displayName: 'Custom Terra',
        enabled: false,
        id: 'openai/gpt-5.6-terra',
        parameters: null,
        pricing: null,
        releasedAt: null,
        settings: null,
        source: 'custom',
        type: 'chat',
      } as unknown as AiProviderModelListItem,
      {
        config: { chatConfig: { reasoningEffort: 'high' } },
        id: 'openai/gpt-6.1-terra',
        type: 'chat',
      } as unknown as AiProviderModelListItem,
    ]);

    const result = await repo.getAiProviderModelList('openai');

    expect(result.map((m) => m.id)).toEqual([
      'openai/gpt-6.1-sol',
      'openai/gpt-5.6-terra',
      'google/gemini-helium',
    ]);

    expect(result.find((m) => m.id === 'openai/gpt-6.1-sol')).toMatchObject({
      abilities: {
        functionCall: true,
        reasoning: true,
        search: true,
        structuredOutput: true,
        vision: true,
      },
      contextWindowTokens: 1_050_000,
      displayName: 'GPT-6.1 Sol',
      enabled: true,
      maxOutput: 128_000,
      releasedAt: '2026-09-29',
      settings: {
        extendParams: ['textVerbosity'],
        reasoningEffort: { default: 'medium', levels: ['low', 'medium', 'high', 'xhigh', 'max'] },
        searchImpl: 'params',
      },
      source: 'custom',
      type: 'chat',
    });

    expect(result.find((m) => m.id === 'openai/gpt-5.6-terra')).toMatchObject({
      abilities: { vision: true },
      contextWindowTokens: 512_000,
      displayName: 'Custom Terra',
      enabled: false,
      releasedAt: '2026-07-09',
      source: 'custom',
    });
  });
});
