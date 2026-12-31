/**
 * @vitest-environment happy-dom
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Nav from './Nav';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('Community Model Details Nav', () => {
  it('renders navigation tabs without official Discord or GitHub links', () => {
    const { container } = render(<Nav />);

    expect(screen.getByText('models.details.overview.title')).toBeTruthy();
    expect(screen.getByText('models.parameterList.title')).toBeTruthy();
    expect(screen.getByText('models.details.related.title')).toBeTruthy();
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.innerHTML).not.toContain('discord.gg');
    expect(container.innerHTML).not.toContain('github.com');
  });
});
