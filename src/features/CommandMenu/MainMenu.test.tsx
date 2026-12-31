import { cleanup, render, screen } from '@testing-library/react';
import { Command } from 'cmdk';
import { afterEach, describe, expect, it, vi } from 'vitest';

import MainMenu from './MainMenu';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/features/Dashboard/hooks/useDashboardFeature', () => ({
  useHomeDashboardFeature: () => ({ enabled: false }),
}));

vi.mock('@/hooks/usePermission', () => ({
  usePermission: () => ({ allowed: true }),
}));

vi.mock('./CommandMenuContext', () => ({
  useCommandMenuContext: () => ({
    menuContext: 'general',
    onClose: vi.fn(),
    pages: [],
    pathname: '/',
    setPages: vi.fn(),
  }),
}));

vi.mock('./ContextCommands', () => ({
  default: () => null,
}));

vi.mock('./useCommandMenu', () => ({
  useCommandMenu: () => ({
    handleCreateAgentTeam: vi.fn(),
    handleCreateLibrary: vi.fn(),
    handleCreatePage: vi.fn(),
    handleCreateSession: vi.fn(),
    handleCreateTask: vi.fn(),
    handleCreateTopic: vi.fn(),
    handleNavigate: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
});

describe('CommandMenu MainMenu', () => {
  it('renders core creation and navigation commands without the official About group', () => {
    render(
      <Command>
        <Command.List>
          <MainMenu />
        </Command.List>
      </Command>,
    );

    expect(screen.getByText('cmdk.newAgent')).toBeInTheDocument();
    expect(screen.getByText('cmdk.settings')).toBeInTheDocument();
    expect(screen.getByText('cmdk.theme')).toBeInTheDocument();
    expect(screen.getByText('cmdk.navigate')).toBeInTheDocument();

    expect(screen.queryByText('cmdk.about')).not.toBeInTheDocument();
    expect(screen.queryByText('cmdk.contactUs')).not.toBeInTheDocument();
    expect(screen.queryByText('cmdk.submitIssue')).not.toBeInTheDocument();
    expect(screen.queryByText('cmdk.starOnGitHub')).not.toBeInTheDocument();
    expect(screen.queryByText('cmdk.communitySupport')).not.toBeInTheDocument();
  });
});
