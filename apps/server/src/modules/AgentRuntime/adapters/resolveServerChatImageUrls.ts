import type { LobeChatDatabase } from '@lobechat/database';
import type { AgentShareVisitorContext, OpenAIChatMessage } from '@lobechat/types';
import { agentShareFileAccessScope, ordinaryFileAccessScope } from '@lobechat/types';
import { TRPCError } from '@trpc/server';
import pMap from 'p-map';

import { READABLE_URL_BATCH_SIZE } from '@/const/readableFileUrls';
import { FileModel } from '@/database/models/file';
import { appEnv } from '@/envs/app';
import { assertContentsNotInRestrictedKnowledgeBase } from '@/server/routers/lambda/_helpers/knowledgeBaseAccess';
import { FileService } from '@/server/services/file';

export interface ResolveServerChatImageUrlsOptions {
  abortSignal?: AbortSignal;
  agentShareVisitor?: AgentShareVisitorContext;
  db?: LobeChatDatabase;
  origin?: string;
  userId?: string;
  workspaceId?: string;
}

const parseAllowedOrigins = (explicitOrigin?: string) => {
  const candidates = explicitOrigin ? [explicitOrigin] : [appEnv.LOBEHUB_URL, appEnv.APP_URL];
  const allowedOrigins = new Set<string>();
  let baseOrigin: string | undefined;

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const origin = new URL(candidate).origin;
      allowedOrigins.add(origin);
      baseOrigin ??= origin;
    } catch {
      continue;
    }
  }

  return { allowedOrigins, baseOrigin };
};

/**
 * Resolve same-origin `/f/:id` image attachments in outbound server LLM payloads
 * to cached storage presigned URLs without mutating persisted messages, Redis
 * state, or context replay snapshots.
 */
export const resolveServerChatImageUrls = async (
  messages: OpenAIChatMessage[],
  options: ResolveServerChatImageUrlsOptions,
): Promise<OpenAIChatMessage[]> => {
  options.abortSignal?.throwIfAborted();
  if (!options.userId || !options.db || messages.length === 0) return messages;

  const { allowedOrigins, baseOrigin } = parseAllowedOrigins(options.origin);
  if (!baseOrigin || allowedOrigins.size === 0) return messages;

  const imageIds = new Map<string, string>();
  for (const message of messages) {
    if (!Array.isArray(message.content)) continue;
    for (const part of message.content) {
      if (part.type !== 'image_url') continue;
      let url: URL;
      try {
        url = new URL(part.image_url.url, baseOrigin);
      } catch {
        continue;
      }
      const match = /^\/f\/([^/]+)$/.exec(url.pathname);
      if (allowedOrigins.has(url.origin) && match) {
        imageIds.set(part.image_url.url, match[1]);
      }
    }
  }

  if (imageIds.size === 0) return messages;

  const accessScope = options.agentShareVisitor
    ? agentShareFileAccessScope(options.agentShareVisitor)
    : ordinaryFileAccessScope;
  const fileModel = new FileModel(options.db, options.userId, options.workspaceId);
  const personalFileModel =
    options.workspaceId && !options.agentShareVisitor
      ? new FileModel(options.db, options.userId)
      : undefined;
  const fileService = new FileService(options.db, options.userId, options.workspaceId);

  const uniqueIds = [...new Set(imageIds.values())];
  const urls: Record<string, string> = {};

  for (let offset = 0; offset < uniqueIds.length; offset += READABLE_URL_BATCH_SIZE) {
    options.abortSignal?.throwIfAborted();
    const batchIds = uniqueIds.slice(offset, offset + READABLE_URL_BATCH_SIZE);

    const foundFiles = await fileModel.findByIds(batchIds, accessScope);
    const foundMap = new Map(foundFiles.map((file) => [file.id, file]));

    const missingIds = batchIds.filter((id) => !foundMap.has(id));
    if (missingIds.length > 0 && personalFileModel) {
      const personalFiles = await personalFileModel.findByIds(missingIds, accessScope);
      for (const file of personalFiles) foundMap.set(file.id, file);
    }

    if (batchIds.some((id) => !foundMap.has(id))) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'File not found' });
    }

    if (!options.agentShareVisitor) {
      await assertContentsNotInRestrictedKnowledgeBase(
        {
          serverDB: options.db,
          userId: options.userId,
          workspaceId: options.workspaceId,
        },
        batchIds,
      );
    }

    const entries = await pMap(
      [...foundMap.values()],
      async (file) => {
        options.abortSignal?.throwIfAborted();
        return [file.id, await fileService.getFullFileUrl(file.url)] as const;
      },
      { concurrency: 8 },
    );

    for (const [id, signedUrl] of entries) {
      if (signedUrl) urls[id] = signedUrl;
    }
  }

  options.abortSignal?.throwIfAborted();

  return messages.map((message) => {
    if (!Array.isArray(message.content)) return message;
    let changed = false;
    const content = message.content.map((part) => {
      if (part.type !== 'image_url') return part;
      const id = imageIds.get(part.image_url.url);
      if (!id) return part;
      const url = urls[id];
      if (!url) throw new Error('Missing readable URL');
      changed = true;
      return { ...part, image_url: { ...part.image_url, url } };
    });
    return changed ? { ...message, content } : message;
  });
};
