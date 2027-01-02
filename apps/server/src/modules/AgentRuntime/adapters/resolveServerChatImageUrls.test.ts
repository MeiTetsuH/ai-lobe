// @vitest-environment node
import type { LobeChatDatabase } from '@lobechat/database';
import { ModelRuntime } from '@lobechat/model-runtime';
import type { OpenAIChatMessage } from '@lobechat/types';
import { agentShareFileAccessScope, ordinaryFileAccessScope } from '@lobechat/types';
import { TRPCError } from '@trpc/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { initModelRuntimeFromDB } from '@/server/modules/ModelRuntime';

import { resolveServerChatImageUrls } from './resolveServerChatImageUrls';
import { ServerLLMTransport } from './ServerLLMTransport';

const mocks = vi.hoisted(() => ({
  appEnv: {
    APP_URL: 'https://app.example.test',
    LOBEHUB_URL: undefined as string | undefined,
  },
  assertContentsNotInRestrictedKnowledgeBase: vi.fn(),
  fileModelConstructs: [] as Array<{ userId: string; workspaceId?: string }>,
  findByIds: vi.fn(),
  getFullFileUrl: vi.fn(),
}));

vi.mock('@/envs/app', () => ({ appEnv: mocks.appEnv }));

vi.mock('@/server/modules/ModelRuntime', () => ({
  initModelRuntimeFromDB: vi.fn(),
  resolveProviderResponseApiMode: vi.fn(async () => undefined),
  resolveServerModel: vi.fn(),
}));

vi.mock('../llmRelay/resolveLlmExecutionSite', () => ({
  resolveLlmExecutionSite: vi.fn(async () => ({ site: 'server' })),
}));

vi.mock('@/database/models/file', () => ({
  FileModel: class {
    findByIds: (...args: unknown[]) => unknown;

    constructor(_db: unknown, userId: string, workspaceId?: string) {
      mocks.fileModelConstructs.push({ userId, workspaceId });
      this.findByIds = (...args: unknown[]) => mocks.findByIds(workspaceId, ...args);
    }
  },
}));

vi.mock('@/server/routers/lambda/_helpers/knowledgeBaseAccess', () => ({
  assertContentsNotInRestrictedKnowledgeBase: mocks.assertContentsNotInRestrictedKnowledgeBase,
}));

vi.mock('@/server/services/file', () => ({
  FileService: class {
    getFullFileUrl = mocks.getFullFileUrl;
  },
}));

const db = {} as LobeChatDatabase;

describe('resolveServerChatImageUrls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.fileModelConstructs.length = 0;
    mocks.appEnv.APP_URL = 'https://app.example.test';
    mocks.appEnv.LOBEHUB_URL = undefined;
    mocks.assertContentsNotInRestrictedKnowledgeBase.mockResolvedValue(undefined);
  });

  it('returns the original array reference without DB lookups when no same-origin /f/:id images exist', async () => {
    const messages: OpenAIChatMessage[] = [
      { content: 'plain text', role: 'user' },
      {
        content: [
          { text: 'external image', type: 'text' },
          { image_url: { url: 'https://cdn.other.test/f/file-1' }, type: 'image_url' },
          { image_url: { url: 'data:image/png;base64,AAAA' }, type: 'image_url' },
        ],
        role: 'user',
      },
    ];

    const resolved = await resolveServerChatImageUrls(messages, { db, userId: 'user-1' });

    expect(resolved).toBe(messages);
    expect(mocks.findByIds).not.toHaveBeenCalled();
    expect(mocks.getFullFileUrl).not.toHaveBeenCalled();
  });

  it('resolves same-origin and relative /f/:id images via getFullFileUrl without mutating input messages', async () => {
    const originalPart = {
      image_url: { detail: 'high' as const, url: 'https://app.example.test/f/file-1' },
      type: 'image_url' as const,
    };
    const relativePart = {
      image_url: { url: '/f/file-2' },
      type: 'image_url' as const,
    };
    const externalPart = {
      image_url: { url: 'https://external.test/photo.png' },
      type: 'image_url' as const,
    };
    const messages: OpenAIChatMessage[] = [
      { content: [originalPart, relativePart, externalPart], role: 'user' },
    ];

    mocks.findByIds.mockResolvedValueOnce([
      { id: 'file-1', url: 'files/u1/one.png' },
      { id: 'file-2', url: 'files/u1/two.png' },
    ]);
    mocks.getFullFileUrl.mockImplementation(
      async (key: string) => `https://storage.test/${key}?sig=1`,
    );

    const resolved = await resolveServerChatImageUrls(messages, { db, userId: 'user-1' });

    expect(resolved).not.toBe(messages);
    expect(originalPart.image_url.url).toBe('https://app.example.test/f/file-1');
    expect(mocks.findByIds).toHaveBeenCalledWith(
      undefined,
      ['file-1', 'file-2'],
      ordinaryFileAccessScope,
    );
    expect(mocks.assertContentsNotInRestrictedKnowledgeBase).toHaveBeenCalledWith(
      { serverDB: db, userId: 'user-1', workspaceId: undefined },
      ['file-1', 'file-2'],
    );
    expect(resolved[0].content).toEqual([
      {
        image_url: { detail: 'high', url: 'https://storage.test/files/u1/one.png?sig=1' },
        type: 'image_url',
      },
      {
        image_url: { url: 'https://storage.test/files/u1/two.png?sig=1' },
        type: 'image_url',
      },
      externalPart,
    ]);
  });

  it('falls back to personal-space uploads when a conversation moved into a workspace', async () => {
    const messages: OpenAIChatMessage[] = [
      {
        content: [
          { image_url: { url: 'https://app.example.test/f/ws-file' }, type: 'image_url' },
          { image_url: { url: 'https://app.example.test/f/personal-file' }, type: 'image_url' },
        ],
        role: 'user',
      },
    ];

    mocks.findByIds
      .mockResolvedValueOnce([{ id: 'ws-file', url: 'files/ws/a.png' }])
      .mockResolvedValueOnce([{ id: 'personal-file', url: 'files/personal/b.png' }]);
    mocks.getFullFileUrl.mockImplementation(async (key: string) => `https://storage.test/${key}`);

    const resolved = await resolveServerChatImageUrls(messages, {
      db,
      userId: 'user-1',
      workspaceId: 'ws-1',
    });

    expect(mocks.findByIds).toHaveBeenNthCalledWith(
      1,
      'ws-1',
      ['ws-file', 'personal-file'],
      ordinaryFileAccessScope,
    );
    expect(mocks.findByIds).toHaveBeenNthCalledWith(
      2,
      undefined,
      ['personal-file'],
      ordinaryFileAccessScope,
    );
    expect(resolved[0].content).toEqual([
      { image_url: { url: 'https://storage.test/files/ws/a.png' }, type: 'image_url' },
      { image_url: { url: 'https://storage.test/files/personal/b.png' }, type: 'image_url' },
    ]);
  });

  it('enforces agentShareFileAccessScope for share visitors without falling back to owner personal space', async () => {
    const shareVisitor = {
      agentId: 'agt-1',
      shareId: 'shr-1',
      visitorId: 'vis-1',
    };
    const messages: OpenAIChatMessage[] = [
      {
        content: [
          { image_url: { url: 'https://app.example.test/f/shared-file' }, type: 'image_url' },
        ],
        role: 'user',
      },
    ];

    mocks.findByIds.mockResolvedValueOnce([]);

    await expect(
      resolveServerChatImageUrls(messages, {
        agentShareVisitor: shareVisitor as any,
        db,
        userId: 'owner-1',
        workspaceId: 'ws-1',
      }),
    ).rejects.toBeInstanceOf(TRPCError);

    expect(mocks.findByIds).toHaveBeenCalledTimes(1);
    expect(mocks.findByIds).toHaveBeenCalledWith(
      'ws-1',
      ['shared-file'],
      agentShareFileAccessScope(shareVisitor as any),
    );
  });

  it('fails closed when a file is inaccessible, restricted, or aborted', async () => {
    const messages: OpenAIChatMessage[] = [
      {
        content: [
          { image_url: { url: 'https://app.example.test/f/secret-file' }, type: 'image_url' },
        ],
        role: 'user',
      },
    ];

    mocks.findByIds.mockResolvedValueOnce([{ id: 'secret-file', url: 'files/u1/secret.png' }]);
    mocks.assertContentsNotInRestrictedKnowledgeBase.mockRejectedValueOnce(
      new TRPCError({ code: 'FORBIDDEN', message: 'Restricted knowledge base' }),
    );

    await expect(resolveServerChatImageUrls(messages, { db, userId: 'user-1' })).rejects.toThrow(
      'Restricted knowledge base',
    );
    expect(mocks.getFullFileUrl).not.toHaveBeenCalled();

    const controller = new AbortController();
    controller.abort();
    await expect(
      resolveServerChatImageUrls(messages, {
        abortSignal: controller.signal,
        db,
        userId: 'user-1',
      }),
    ).rejects.toThrow();
  });

  it('batches more than 100 distinct image IDs sequentially', async () => {
    const ids = Array.from({ length: 105 }, (_, index) => `file-${index}`);
    const messages: OpenAIChatMessage[] = [
      {
        content: ids.map((id) => ({
          image_url: { url: `https://app.example.test/f/${id}` },
          type: 'image_url' as const,
        })),
        role: 'user',
      },
    ];

    mocks.findByIds.mockImplementation(async (_wsId: string | undefined, batch: string[]) =>
      batch.map((id) => ({ id, url: `files/${id}.png` })),
    );
    mocks.getFullFileUrl.mockImplementation(async (key: string) => `https://storage.test/${key}`);

    const resolved = await resolveServerChatImageUrls(messages, { db, userId: 'user-1' });

    expect(mocks.findByIds).toHaveBeenCalledTimes(2);
    expect(mocks.findByIds.mock.calls[0][1]).toHaveLength(100);
    expect(mocks.findByIds.mock.calls[1][1]).toHaveLength(5);
    expect((resolved[0].content as any[])[104].image_url.url).toBe(
      'https://storage.test/files/file-104.png',
    );
  });

  it('resolves /f/:id image URLs inside ServerLLMTransport outbound payloads without mutating context messages', async () => {
    const chat = vi.fn().mockImplementation(async () => new Response(''));
    vi.mocked(initModelRuntimeFromDB).mockResolvedValue(new ModelRuntime({ chat }));

    mocks.findByIds.mockResolvedValue([{ id: 'img-1', url: 'files/u1/img-1.png' }]);
    mocks.getFullFileUrl.mockResolvedValue('https://r2.test/files/u1/img-1.png?X-Amz-Signature=ok');

    const contextMessages: OpenAIChatMessage[] = [
      {
        content: [{ image_url: { url: 'https://app.example.test/f/img-1' }, type: 'image_url' }],
        role: 'user',
      },
    ];

    const transport = new ServerLLMTransport({
      operationId: 'op-1',
      serverDB: db,
      stepIndex: 0,
      topicId: 'topic-1',
      userId: 'user-1',
    } as any);

    await transport.streamWithContext({
      appendMessages: [{ content: 'summarize', role: 'user' }],
      context: { messages: contextMessages } as any,
      model: 'openai/gpt-5.6-terra',
      provider: 'openai',
      state: {} as any,
    });

    await transport.stream({
      messages: contextMessages as any,
      model: 'openai/gpt-5.6-terra',
      provider: 'openai',
    });

    expect(chat).toHaveBeenCalledTimes(2);
    expect(chat.mock.calls[0][0].messages[0].content[0].image_url.url).toBe(
      'https://r2.test/files/u1/img-1.png?X-Amz-Signature=ok',
    );
    expect(chat.mock.calls[1][0].messages[0].content[0].image_url.url).toBe(
      'https://r2.test/files/u1/img-1.png?X-Amz-Signature=ok',
    );
    expect((contextMessages[0].content as any[])[0].image_url.url).toBe(
      'https://app.example.test/f/img-1',
    );
  });
});
