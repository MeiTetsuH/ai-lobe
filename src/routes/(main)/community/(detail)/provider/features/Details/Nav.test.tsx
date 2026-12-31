/**
 * @vitest-environment happy-dom
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DetailProvider } from '../DetailProvider';
import Nav from './Nav';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('Community Provider Details Nav', () => {
  it('renders provider tabs without official Discord or GitHub links', () => {
    const { container } = render(
      <DetailProvider config={{ identifier: 'openai' }}>
        <Nav />
      </DetailProvider>,
    );

    expect(screen.getByText('providers.details.overview.title')).toBeTruthy();
    expect(screen.getByText('providers.details.guide.title')).toBeTruthy();
    expect(screen.getByText('providers.details.related.title')).toBeTruthy();
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.innerHTML).not.toContain('discord.gg');
    expect(container.innerHTML).not.toContain('github.com');
  });
});
