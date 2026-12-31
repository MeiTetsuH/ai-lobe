import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ImageType } from '@/hooks/useScreenshot';

import Preview from './Preview';
import { WidthMode } from './type';

vi.mock('@/components/AgentAvatar', () => ({
  default: () => <div data-testid="agent-avatar" />,
}));

vi.mock('@/components/Branding', () => ({
  ProductLogo: () => <div data-testid="product-logo" />,
}));

vi.mock('@/components/LobeIcons', () => ({
  ModelTag: () => <div data-testid="model-tag" />,
}));

vi.mock('@/features/PluginTag', () => ({
  default: () => <div data-testid="plugin-tag" />,
}));

vi.mock('./ChatList', () => ({
  default: () => <div data-testid="chat-list" />,
}));

vi.mock('@/store/agent', () => ({
  useAgentStore: (
    selector: (s: { activeAgentId: string; agentMap: Record<string, unknown> }) => unknown,
  ) => selector({ activeAgentId: 'agt_1', agentMap: {} }),
}));

vi.mock('@/store/agent/selectors', () => ({
  agentByIdSelectors: {
    getAgentModelById: () => () => 'gpt-4o',
  },
  agentSelectors: {
    currentAgentAvatar: () => '🤖',
    currentAgentBackgroundColor: () => undefined,
    currentAgentConfig: () => ({ plugins: [] }),
    currentAgentDisplayName: () => 'Assistant',
    currentAgentModel: () => 'gpt-4o',
    currentAgentSystemRole: () => '',
    getAgentConfigById: () => () => ({ plugins: [] }),
    getAgentMetaById: () => () => ({ title: 'Assistant' }),
  },
  builtinAgentSelectors: {
    inboxAgentId: () => 'inbox',
    isInboxAgent: () => false,
  },
}));

describe('ShareImage Preview', () => {
  it('keeps ProductLogo in footer without rendering official lobehub.com homepage URL', () => {
    render(
      <Preview
        withBackground
        withFooter
        context={{ agentId: 'agt_1', scope: 'main', topicId: 'tpc_1' }}
        imageType={ImageType.PNG}
        messages={[]}
        widthMode={WidthMode.Narrow}
        withPluginInfo={false}
        withSystemRole={false}
      />,
    );

    expect(screen.getByTestId('product-logo')).toBeInTheDocument();
    expect(screen.queryByText(/lobehub\.com/i)).not.toBeInTheDocument();
  });
});
