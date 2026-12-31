/**
 * @vitest-environment happy-dom
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Nav from './Nav';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
  }),
}));

describe('Community Group Agent Details Nav', () => {
  it('renders group agent tabs without the official Discord link', () => {
    const { container } = render(<Nav />);

    expect(screen.getByText('Overview')).toBeTruthy();
    expect(screen.getByText('System Role')).toBeTruthy();
    expect(screen.getByText('Versions')).toBeTruthy();
    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.innerHTML).not.toContain('discord.gg');
  });
});
