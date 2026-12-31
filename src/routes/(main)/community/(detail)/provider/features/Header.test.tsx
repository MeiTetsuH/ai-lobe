import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Header from './Header';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? _key,
  }),
}));

vi.mock('@/components/LobeIcons', () => ({
  ProviderCombine: ({ provider }: { provider: string }) => <div>{provider}</div>,
}));

vi.mock('./DetailProvider', () => ({
  useDetailContext: () => ({
    description: 'OpenAI provider',
    identifier: 'openai',
    modelsUrl: 'https://platform.openai.com/docs/models',
    name: 'OpenAI',
    url: 'https://openai.com',
  }),
}));

describe('Community Provider Detail Header', () => {
  it('keeps the provider website link and omits official LobeHub GitHub links', () => {
    render(<Header />);

    const links = screen.getAllByRole('link');
    expect(links.length).toBeGreaterThan(0);
    expect(links.every((link) => link.getAttribute('href') === 'https://openai.com')).toBe(true);
    expect(links.some((link) => link.getAttribute('href')?.includes('github.com/lobehub'))).toBe(
      false,
    );
  });
});
