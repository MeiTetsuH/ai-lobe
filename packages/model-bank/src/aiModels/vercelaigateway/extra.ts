import { vercelAIGatewayDeepSeekModels } from './deepseek';
import { vercelAIGatewayTencentModels } from './tencent';

/** Additional chat model cards maintained for Vercel AI Gateway. */
export const vercelAIGatewayExtraChatModels = [
  ...vercelAIGatewayDeepSeekModels,
  ...vercelAIGatewayTencentModels,
];
