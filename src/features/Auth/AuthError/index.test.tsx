/**
 * @vitest-environment happy-dom
 */
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import AuthErrorPage from './index';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('AuthErrorPage', () => {
  it('renders retry and home links without the official Discord support button', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/auth-error?error=access-denied']}>
        <AuthErrorPage />
      </MemoryRouter>,
    );

    const links = Array.from(container.querySelectorAll('a'));
    const hrefs = links.map((link) => link.getAttribute('href'));

    expect(hrefs).toEqual(['/signin', '/']);
    expect(screen.getByText('ErrorCode: access-denied')).toBeTruthy();
    expect(screen.queryByText('actions.discord')).toBeNull();
    expect(container.innerHTML).not.toContain('discord.gg');
  });
});
