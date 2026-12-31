import { describe, expect, it, vi } from 'vitest';

import type { LegacyContextItem } from '@/database/models/userMemory/consolidation';

import { MemoryConsolidationService } from '../service';

const makeItem = (title: string): LegacyContextItem =>
  ({
    associatedObjects: [],
    associatedSubjects: [],
    capturedAt: new Date('2026-12-25T00:00:00.000Z'),
    description: `${title} details`,
    id: 'mem-1',
    title,
  }) as unknown as LegacyContextItem;

const contexts = [
  {
    id: 'ctx-fundraising',
    lastEvidenceAt: new Date('2026-12-24T00:00:00.000Z'),
    recall: 'Fundraising Series A',
    text: 'Fundraising | 档案：Series A',
    title: 'Fundraising',
  },
];

const createServiceWithMockRoute = (reply: Record<string, unknown>) => {
  const service = new MemoryConsolidationService({} as any, 'user-1', 'run-1');
  vi.spyOn(service as any, 'generate').mockResolvedValue(reply);
  return service;
};

describe('MemoryConsolidationService.route', () => {
  it('opens a new context when the model is unsure about an existing one', async () => {
    const service = createServiceWithMockRoute({
      confidence: 0.55,
      context: 'ctx-fundraising',
      new_context_title: '',
      reason: 'only weakly related',
      route: 'evidence',
    });

    const result = await service.route(makeItem('Office move'), contexts);

    expect(result.context).toBe('new');
    expect(result.route).toBe('evidence');
  });

  it('keeps an existing context when confidence meets the threshold', async () => {
    const service = createServiceWithMockRoute({
      confidence: 0.72,
      context: 'ctx-fundraising',
      new_context_title: '',
      reason: 'same fundraising effort',
      route: 'evidence',
    });

    const result = await service.route(makeItem('Term sheet update'), contexts);

    expect(result.context).toBe('ctx-fundraising');
    expect(result.route).toBe('evidence');
  });

  it('defaults an unknown route value to evidence so the memory is kept', async () => {
    const service = createServiceWithMockRoute({
      confidence: 0.9,
      context: 'ctx-fundraising',
      new_context_title: '',
      reason: 'next round update',
      route: 'new',
    });

    const result = await service.route(makeItem('Fundraising second round'), contexts);

    expect(result.context).toBe('ctx-fundraising');
    expect(result.route).toBe('evidence');
  });
});
