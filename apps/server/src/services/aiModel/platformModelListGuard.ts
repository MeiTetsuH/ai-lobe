import type { ChatModelCard } from '@lobechat/types';
import type { AiFullModelCard } from 'model-bank';
import { ModelProvider } from 'model-bank';

import { AiProviderModel } from '@/database/models/aiProvider';
import type { LobeChatDatabase } from '@/database/type';
import { getServerAiProviderConfig } from '@/server/globalConfig';
import { initModelRuntimeForRequest } from '@/server/modules/AgentRuntime/llmRelay/oneShot';
import { KeyVaultsGateKeeper } from '@/server/modules/KeyVaultsEncrypt';

const PROVIDER_MODEL_LIST_ENV_KEYS: Partial<Record<ModelProvider, string>> = {
  [ModelProvider.Bedrock]: 'AWS_BEDROCK_MODEL_LIST',
  [ModelProvider.GiteeAI]: 'GITEE_AI_MODEL_LIST',
  [ModelProvider.TencentCloud]: 'TENCENT_CLOUD_MODEL_LIST',
};

const USER_CREDENTIAL_OR_ENDPOINT_KEYS = [
  'accessKeyId',
  'accessToken',
  'apiKey',
  'appId',
  'baseURL',
  'baseURLOrAccountID',
  'bearerToken',
  'customHeaders',
  'endpoint',
  'oauthAccessToken',
  'oauthAccountId',
  'password',
  'secretAccessKey',
  'sessionToken',
  'username',
] as const;

export const getExplicitProviderModelListEnvValue = (provider: string): string | undefined => {
  if (!Object.values(ModelProvider).includes(provider as ModelProvider)) return undefined;

  const envKey =
    PROVIDER_MODEL_LIST_ENV_KEYS[provider as ModelProvider] ??
    `${provider.toUpperCase()}_MODEL_LIST`;
  const raw = process.env[envKey]?.trim();

  return raw || undefined;
};

export const hasUserSuppliedProviderCredentials = (
  keyVaults: Record<string, unknown> | null | undefined,
): boolean => {
  if (!keyVaults || typeof keyVaults !== 'object') return false;

  for (const key of USER_CREDENTIAL_OR_ENDPOINT_KEYS) {
    const value = keyVaults[key];
    if (typeof value === 'string' && value.trim().length > 0) return true;
    if (value && typeof value === 'object' && Object.keys(value).length > 0) return true;
  }

  return false;
};

export interface ResolvePlatformModelListsParams {
  db: LobeChatDatabase;
  provider: string;
  serverModelLists?: AiFullModelCard[];
  userId: string;
  workspaceId?: string;
}

/**
 * Returns the operator-configured `serverModelLists` when BOTH:
 * 1. `<PROVIDER>_MODEL_LIST` is explicitly set in the server environment, AND
 * 2. The caller has no BYOK credential or custom endpoint stored in `ai_providers.keyVaults`.
 *
 * Returns `undefined` when unfiltered remote model discovery applies.
 */
export const resolvePlatformRestrictedModelLists = async ({
  db,
  provider,
  serverModelLists,
  userId,
  workspaceId,
}: ResolvePlatformModelListsParams): Promise<AiFullModelCard[] | undefined> => {
  if (!getExplicitProviderModelListEnvValue(provider)) return undefined;
  if (!db) return undefined;

  const providerRow = await new AiProviderModel(db, userId, workspaceId).findById(provider);
  if (providerRow?.settings?.sdkType && providerRow.settings.sdkType !== provider) {
    return undefined;
  }

  const decryptedKeyVaults = providerRow?.keyVaults
    ? await KeyVaultsGateKeeper.getUserKeyVaults(providerRow.keyVaults, userId).catch(() => ({}))
    : {};

  if (hasUserSuppliedProviderCredentials(decryptedKeyVaults)) return undefined;

  if (serverModelLists) return serverModelLists;

  const serverConfig = await getServerAiProviderConfig(provider as ModelProvider);
  return serverConfig.serverModelLists;
};

const toAllowedChatModelCard = (
  serverCard: AiFullModelCard,
  remoteCard?: ChatModelCard,
): ChatModelCard => {
  const abilities = serverCard.abilities;
  const files = abilities?.files ?? remoteCard?.files;
  const functionCall = abilities?.functionCall ?? remoteCard?.functionCall;
  const imageOutput = abilities?.imageOutput ?? remoteCard?.imageOutput;
  const reasoning = abilities?.reasoning ?? remoteCard?.reasoning;
  const search = abilities?.search ?? remoteCard?.search;
  const video = abilities?.video ?? remoteCard?.video;
  const vision = abilities?.vision ?? remoteCard?.vision;

  return {
    ...remoteCard,
    ...serverCard,
    contextWindowTokens: serverCard.contextWindowTokens ?? remoteCard?.contextWindowTokens,
    description: serverCard.description ?? remoteCard?.description,
    displayName: serverCard.displayName ?? remoteCard?.displayName ?? serverCard.id,
    enabled: serverCard.enabled ?? remoteCard?.enabled ?? false,
    ...(typeof files === 'boolean' ? { files } : {}),
    ...(typeof functionCall === 'boolean' ? { functionCall } : {}),
    id: serverCard.id,
    ...(typeof imageOutput === 'boolean' ? { imageOutput } : {}),
    ...(typeof reasoning === 'boolean' ? { reasoning } : {}),
    ...(typeof search === 'boolean' ? { search } : {}),
    type: serverCard.type ?? remoteCard?.type ?? 'chat',
    ...(typeof video === 'boolean' ? { video } : {}),
    ...(typeof vision === 'boolean' ? { vision } : {}),
  } as ChatModelCard;
};

export const restrictRemoteModelsToPlatformList = (
  remoteList: ChatModelCard[] | undefined,
  serverModelLists: AiFullModelCard[],
): ChatModelCard[] => {
  const allowedIds = new Set(serverModelLists.map((model) => model.id));
  const remoteById = new Map<string, ChatModelCard>();

  for (const model of remoteList ?? []) {
    if (allowedIds.has(model.id) && !remoteById.has(model.id)) {
      remoteById.set(model.id, model);
    }
  }

  return serverModelLists.map((serverCard) =>
    toAllowedChatModelCard(serverCard, remoteById.get(serverCard.id)),
  );
};

export const fetchProviderModelsForRequest = async ({
  db,
  provider,
  userId,
  workspaceId,
}: {
  db: LobeChatDatabase;
  provider: string;
  userId: string;
  workspaceId?: string;
}): Promise<ChatModelCard[]> => {
  const [agentRuntime, restrictedModelLists] = await Promise.all([
    initModelRuntimeForRequest(db, userId, provider, { workspaceId }),
    resolvePlatformRestrictedModelLists({ db, provider, userId, workspaceId }),
  ]);

  const list = await agentRuntime.models();

  if (!restrictedModelLists) return list;

  return restrictRemoteModelsToPlatformList(list, restrictedModelLists);
};

export const filterBatchRemoteModelsForPlatformConfig = async <T extends { id: string }>({
  db,
  models,
  provider,
  serverModelLists,
  userId,
  workspaceId,
}: ResolvePlatformModelListsParams & {
  models: T[];
}): Promise<T[]> => {
  const restrictedModelLists = await resolvePlatformRestrictedModelLists({
    db,
    provider,
    serverModelLists,
    userId,
    workspaceId,
  });

  if (!restrictedModelLists) return models;

  const allowedIds = new Set(restrictedModelLists.map((model) => model.id));
  return models.filter((model) => allowedIds.has(model.id));
};
