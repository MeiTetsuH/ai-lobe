import type { AIChatModelCard } from '../../types/aiModel';

export const openrouterGpt61Models: AIChatModelCard[] = [
  {
    abilities: {
      functionCall: true,
      reasoning: true,
      search: true,
      structuredOutput: true,
      vision: true,
    },
    contextWindowTokens: 1_050_000,
    description:
      'GPT-6.1 Sol delivers near-Astra performance for complex coding, computer use, and professional work at a lower cost.',
    displayName: 'GPT-6.1 Sol',
    enabled: false,
    family: 'gpt',
    generation: 'gpt-6.1',
    id: 'openai/gpt-6.1-sol',
    knowledgeCutoff: '2026-04',
    maxOutput: 128_000,
    /** @see https://openrouter.ai/openai/gpt-6.1-sol */
    pricing: {
      units: [
        {
          name: 'textInput',
          strategy: 'tiered',
          tiers: [
            { rate: 2, upTo: 272_000 },
            { rate: 4, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
        {
          name: 'textInput_cacheRead',
          strategy: 'tiered',
          tiers: [
            { rate: 0.1, upTo: 272_000 },
            { rate: 0.2, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
        {
          name: 'textInput_cacheWrite',
          strategy: 'tiered',
          tiers: [
            { rate: 2.5, upTo: 272_000 },
            { rate: 5, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
        {
          name: 'textOutput',
          strategy: 'tiered',
          tiers: [
            { rate: 10, upTo: 272_000 },
            { rate: 15, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
      ],
    },
    releasedAt: '2026-09-29',
    settings: {
      extendParams: ['textVerbosity'],
      reasoningEffort: { default: 'medium', levels: ['low', 'medium', 'high', 'xhigh', 'max'] },
      searchImpl: 'params',
    },
    type: 'chat',
  },
  {
    abilities: {
      functionCall: true,
      reasoning: true,
      search: true,
      structuredOutput: true,
      vision: true,
    },
    contextWindowTokens: 1_050_000,
    description:
      'GPT-6.1 Terra is a fast, efficient model for visual reasoning, precise computer use, and clear, natural writing.',
    displayName: 'GPT-6.1 Terra',
    enabled: false,
    family: 'gpt',
    generation: 'gpt-6.1',
    id: 'openai/gpt-6.1-terra',
    knowledgeCutoff: '2026-06',
    maxOutput: 128_000,
    /** @see https://openrouter.ai/openai/gpt-6.1-terra */
    pricing: {
      units: [
        {
          name: 'textInput',
          strategy: 'tiered',
          tiers: [
            { rate: 1, upTo: 272_000 },
            { rate: 2, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
        {
          name: 'textInput_cacheRead',
          strategy: 'tiered',
          tiers: [
            { rate: 0.05, upTo: 272_000 },
            { rate: 0.1, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
        {
          name: 'textInput_cacheWrite',
          strategy: 'tiered',
          tiers: [
            { rate: 1.25, upTo: 272_000 },
            { rate: 2.5, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
        {
          name: 'textOutput',
          strategy: 'tiered',
          tiers: [
            { rate: 5, upTo: 272_000 },
            { rate: 7.5, upTo: 'infinity' },
          ],
          unit: 'millionTokens',
        },
      ],
    },
    releasedAt: '2026-10-26',
    settings: {
      extendParams: ['textVerbosity'],
      reasoningEffort: {
        default: 'medium',
        levels: ['none', 'low', 'medium', 'high', 'xhigh', 'max'],
      },
      searchImpl: 'params',
    },
    type: 'chat',
  },
];
