import type { AIChatModelCard } from '../../types/aiModel';

/** Tencent Hunyuan models served through Vercel AI Gateway. */
export const vercelAIGatewayTencentModels: AIChatModelCard[] = [
  {
    abilities: {
      functionCall: true,
      reasoning: true,
      structuredOutput: true,
      vision: true,
    },
    contextWindowTokens: 1_048_576,
    description:
      'Tencent Hy4.1 Flash is an upgraded 220B-parameter (12B active) MoE model with a 1M context window, vision input, reasoning, tool calling, structured outputs, and implicit prompt caching.',
    displayName: 'Tencent Hy4.1 Flash',
    enabled: true,
    family: 'hunyuan',
    generation: 'hunyuan-4.1',
    id: 'tencent/hy4.1-flash',
    maxOutput: 131_072,
    pricing: {
      units: [
        { name: 'textInput_cacheRead', rate: 0.0024, strategy: 'fixed', unit: 'millionTokens' },
        { name: 'textInput', rate: 0.056, strategy: 'fixed', unit: 'millionTokens' },
        { name: 'textOutput', rate: 0.2248, strategy: 'fixed', unit: 'millionTokens' },
      ],
    },
    releasedAt: '2026-12-23',
    type: 'chat',
  },
];
