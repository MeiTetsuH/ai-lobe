import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AboutPage from './index';

vi.mock('@/features/Settings/features/SettingHeader', () => ({
  default: ({ title }: { title: string }) => <div data-testid="setting-header">{title}</div>,
}));

vi.mock('./features/Version', () => ({
  default: ({ mobile }: { mobile?: boolean }) => (
    <div data-testid="about-version">{mobile ? 'mobile' : 'desktop'}</div>
  ),
}));

vi.mock('./features/UpdateChannel', () => ({
  default: () => <div data-testid="about-update-channel" />,
}));

afterEach(() => {
  cleanup();
});

describe('Settings About page', () => {
  it('renders only version info without analytics, social cards, contact, or legal links', () => {
    render(<AboutPage />);

    expect(screen.getByTestId('setting-header')).toBeInTheDocument();
    expect(screen.getByTestId('about-version')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByText('analytics.title')).toBeNull();
    expect(screen.queryByText('contact')).toBeNull();
    expect(screen.queryByText('legal')).toBeNull();
    expect(screen.queryByText('GitHub')).toBeNull();
    expect(screen.queryByText('Discord')).toBeNull();
  });
});
