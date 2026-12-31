import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import ProviderItem from './Item';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? _key,
  }),
}));

vi.mock('@/components/LobeIcons', () => ({
  ModelTag: ({ model }: { model: string }) => <span>{model}</span>,
  ProviderCombine: ({ provider }: { provider: string }) => <div>{provider}</div>,
}));

vi.mock('@/features/Workspace/useWorkspaceAwareNavigate', () => ({
  useWorkspaceAwareNavigate: () => vi.fn(),
}));

vi.mock('@/features/Workspace/WorkspaceLink', () => ({
  default: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

describe('Community Provider List Item', () => {
  it('keeps the provider website link and omits official LobeHub GitHub links', () => {
    render(
      <ProviderItem
        chatModels={[]}
        description="OpenAI provider"
        id="openai"
        identifier="openai"
        modelCount={1}
        models={['gpt-4o']}
        name="OpenAI"
        settings={{}}
        url="https://openai.com"
      />,
    );

    const links = screen.getAllByRole('link');
    expect(links.some((link) => link.getAttribute('href') === 'https://openai.com')).toBe(true);
    expect(links.some((link) => link.getAttribute('href')?.includes('github.com/lobehub'))).toBe(
      false,
    );
  });
});
