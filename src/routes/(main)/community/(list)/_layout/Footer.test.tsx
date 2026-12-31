/**
 * @vitest-environment happy-dom
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Footer from './Footer';

const marketAuthState = vi.hoisted(() => ({
  isAuthenticated: false,
  signIn: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/hooks/useIsDark', () => ({
  useIsDark: () => false,
}));

vi.mock('@/layout/AuthProvider/MarketAuth', () => ({
  useMarketAuth: () => marketAuthState,
}));

describe('Community List Layout Footer', () => {
  it('renders nothing when authenticated instead of the official GitHub/feedback footer', () => {
    marketAuthState.isAuthenticated = true;

    const { container } = render(<Footer />);

    expect(container.firstChild).toBeNull();
  });

  it('keeps the market sign-in prompt when unauthenticated', () => {
    marketAuthState.isAuthenticated = false;

    render(<Footer />);

    expect(screen.getByText('footer.title')).toBeTruthy();
    expect(screen.getByText('user.login')).toBeTruthy();
  });
});
