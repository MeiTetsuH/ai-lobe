import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

const analyticsTrack = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en-US' },
    t: (key: string) =>
      ({
        'userPanel.help': 'Help',
        'userPanel.inviteFriend': 'Invite a friend',
        'userPanel.setting': 'Settings',
      })[key] || key,
  }),
}));

interface RenderFooterOptions {
  bugReportItem?: unknown;
  bugReportLab?: boolean;
  enableBusinessFeatures?: boolean;
  layout?: 'compact' | 'expanded';
  showEvalEntry?: boolean;
  showSettingsEntry?: boolean;
}

let mockServerConfigState: Record<string, unknown>;
let mockUserState: Record<string, unknown>;

const renderFooter = async ({
  bugReportItem = null,
  bugReportLab = false,
  enableBusinessFeatures = false,
  layout = 'compact',
  showEvalEntry = false,
  showSettingsEntry = true,
}: RenderFooterOptions = {}) => {
  vi.resetModules();
  analyticsTrack.mockReset();
  vi.stubGlobal('localStorage', {
    getItem: vi.fn(() => null),
    removeItem: vi.fn(),
    setItem: vi.fn(),
  });

  mockServerConfigState = {
    enableBusinessFeatures,
  };
  mockUserState = {
    defaultSettings: {},
    preference: { lab: { enableTopicBugReport: bugReportLab } },
    settings: { general: {} },
  };

  function createAnalyticsApi() {
    return {
      analytics: { track: analyticsTrack },
    };
  }
  vi.doMock('@/libs/analytics/client', () => ({
    useAnalytics: createAnalyticsApi,
  }));
  function provideBugReportItem() {
    return bugReportItem;
  }
  vi.doMock('@/business/client/hooks/useHelpMenuBugReportItem', () => ({
    useHelpMenuBugReportItem: provideBugReportItem,
  }));
  vi.doMock('@/features/User/UserPanel/ThemeButton', () => ({
    default: () => <button type="button">Theme</button>,
  }));
  vi.doMock('@/features/Workspace/WorkspaceLink', () => ({
    default: ({ children, to }: { children: React.ReactNode; to: string }) => (
      <a href={to}>{children}</a>
    ),
  }));
  function createNavLayoutState() {
    return {
      bottomMenuItems: [],
      footer: {
        hideGitHub: false,
        layout,
        showEvalEntry,
        showSettingsEntry,
      },
      topNavItems: [],
      userPanel: {
        showDataImporter: false,
        showMemory: true,
      },
    };
  }
  vi.doMock('@/hooks/useNavLayout', () => ({
    useNavLayout: createNavLayoutState,
  }));
  function selectFromServerConfigStore(selector: (state: Record<string, unknown>) => unknown) {
    return selector(mockServerConfigState);
  }
  vi.doMock('@/store/serverConfig', () => ({
    serverConfigSelectors: {
      enableBusinessFeatures: (s: Record<string, unknown>) => !!s.enableBusinessFeatures,
    },
    useServerConfigStore: selectFromServerConfigStore,
  }));
  function selectFromUserStore(selector: (state: Record<string, unknown>) => unknown) {
    return selector(mockUserState);
  }
  vi.doMock('@/store/user', () => ({
    useUserStore: selectFromUserStore,
  }));

  const { default: Footer } = await import('./index');

  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<Footer />} path="/" />
      </Routes>
    </MemoryRouter>,
  );
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.doUnmock('@/libs/analytics/client');
  vi.doUnmock('@/business/client/hooks/useHelpMenuBugReportItem');
  vi.doUnmock('@/features/User/UserPanel/ThemeButton');
  vi.doUnmock('@/features/Workspace/WorkspaceLink');
  vi.doUnmock('@/hooks/useNavLayout');
  vi.doUnmock('@/store/serverConfig');
  vi.doUnmock('@/store/user');
});

describe('Footer settings and empty menu handling', () => {
  it('hides the Help button when no menu items exist and keeps the Settings icon', async () => {
    await renderFooter();

    expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Settings' }).closest('a')).toHaveAttribute(
      'href',
      '/settings',
    );
  }, 20000);

  it('shows Settings as its own icon in compact layout, not inside the Help menu', async () => {
    const user = userEvent.setup();
    await renderFooter({ enableBusinessFeatures: true });

    expect(screen.getByRole('button', { name: 'Settings' }).closest('a')).toHaveAttribute(
      'href',
      '/settings',
    );

    await user.click(screen.getByRole('button', { name: 'Help' }));
    const menu = (await screen.findByText('Invite a friend')).closest('[role="menu"]')!;

    expect(menu.textContent).not.toContain('Settings');
    expect(screen.queryByRole('link', { name: 'GitHub' })).not.toBeInTheDocument();
  }, 20000);

  it('omits GitHub icon and empty Help button in expanded layout while keeping ThemeButton and Evaluation Lab', async () => {
    await renderFooter({ layout: 'expanded', showSettingsEntry: false });

    expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'GitHub' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Theme' })).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/eval');
  }, 20000);

  it('shows Settings inside the Help menu in expanded layout without official links', async () => {
    const user = userEvent.setup();
    await renderFooter({ layout: 'expanded', showSettingsEntry: true });

    expect(screen.queryByRole('link', { name: 'GitHub' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Help' }));
    expect(await screen.findByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    );
  }, 20000);
});

describe('Footer help menu tracking', () => {
  it('tracks menu open with only the remaining visible item keys', async () => {
    const user = userEvent.setup();
    await renderFooter({ enableBusinessFeatures: true });

    await user.click(screen.getByRole('button', { name: 'Help' }));

    const openedCall = analyticsTrack.mock.calls.find(
      ([event]) => event?.name === 'home_footer_menu_opened',
    );
    expect(openedCall).toBeTruthy();
    const keys = (openedCall![0].properties.keys as string).split(',');
    expect(keys).toEqual(['inviteFriend']);
  }, 20000);

  it('tracks a unified click event when the invite friend entry is clicked', async () => {
    const user = userEvent.setup();
    await renderFooter({ enableBusinessFeatures: true });

    await user.click(screen.getByRole('button', { name: 'Help' }));
    await user.click(await screen.findByText('Invite a friend'));

    expect(analyticsTrack).toHaveBeenCalledWith({
      name: 'home_footer_menu_clicked',
      properties: { key: 'inviteFriend', spm: 'homepage.footer.inviteFriend.clicked' },
    });
  }, 20000);

  it('does not render the invite friend entry without business features', async () => {
    const user = userEvent.setup();
    await renderFooter({ enableBusinessFeatures: false, showEvalEntry: true });

    await user.click(screen.getByRole('button', { name: 'Help' }));
    await screen.findByText('Evaluation Lab');

    expect(screen.queryByText('Invite a friend')).not.toBeInTheDocument();
  }, 20000);

  it.each([
    ['shows', true],
    ['hides', false],
  ])(
    '%s the deployment bug report entry by the lab',
    async (_case, bugReportLab) => {
      const user = userEvent.setup();
      await renderFooter({
        bugReportItem: { key: 'reportBug', label: 'Report Bug', onClick: vi.fn() },
        bugReportLab,
        enableBusinessFeatures: true,
      });

      await user.click(screen.getByRole('button', { name: 'Help' }));
      await screen.findByText('Invite a friend');

      expect(!!screen.queryByText('Report Bug')).toBe(bugReportLab);
    },
    20000,
  );

  it('groups remaining entries, each separated once, without official links', async () => {
    const user = userEvent.setup();
    await renderFooter({
      bugReportItem: { key: 'reportBug', label: 'Report Bug', onClick: vi.fn() },
      bugReportLab: true,
      enableBusinessFeatures: true,
      showEvalEntry: true,
    });

    await user.click(screen.getByRole('button', { name: 'Help' }));
    const menu = (await screen.findByText('Invite a friend')).closest('[role="menu"]')!;
    const sequence = [...menu.querySelectorAll('[role="menuitem"], [role="separator"]')].map(
      (node) => (node.getAttribute('role') === 'separator' ? '|' : node.textContent),
    );

    expect(sequence).toEqual(['Invite a friend', '|', 'Report Bug', '|', 'Evaluation Lab']);
  }, 20000);
});
