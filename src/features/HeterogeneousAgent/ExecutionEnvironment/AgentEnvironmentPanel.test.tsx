import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AgentEnvironmentPanel from './AgentEnvironmentPanel';

const state = vi.hoisted(() => ({
  devices: [] as Record<string, unknown>[],
  enableManagedCloudDevice: false,
  selectExecutionTarget: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock('@lobechat/const', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isDesktop: false,
}));

vi.mock('@/business/client/features/ManagedDeviceCreateEntry', () => ({
  default: () => <div data-testid="managed-device-create-entry" />,
}));
vi.mock('@/business/client/hooks/useManagedDeviceFeatured', () => ({
  useManagedDeviceFeatured: () => false,
}));
vi.mock('@/features/ChatInput/hooks/useSelectExecutionTarget', () => ({
  useSelectExecutionTarget: () => state.selectExecutionTarget,
}));
vi.mock('@/features/DeviceManager/BindAgent', () => ({
  resolveAgentManagedDeviceVisibility: () => 'private',
}));
vi.mock('@/features/DeviceManager/devicePicker', () => ({
  isCurrentMachineDevice: () => false,
  splitPickerDevices: (devices: unknown[]) => ({ available: devices, offline: [] }),
  useCurrentMachine: () => undefined,
}));
vi.mock('@/features/DeviceManager/OfflineDevicesToggle', () => ({
  OfflineDevicesToggle: () => null,
}));
vi.mock('@/features/DeviceManager/PrivateDeviceBlock', () => ({
  PrivateDeviceBlockPopover: ({ children }: { children: unknown }) => children,
}));
vi.mock('@/features/ResourcePermission/useAgentManagementAccess', () => ({
  useAgentManagementAccess: () => ({ canManageAgent: true }),
}));
vi.mock('@/features/Workspace/useWorkspaceAwareNavigate', () => ({
  useWorkspaceAwareNavigate: () => vi.fn(),
}));
vi.mock('@/store/agent', () => ({
  useAgentStore: (selector: (s: object) => unknown) =>
    selector({
      agentMap: {
        'agent-1': { id: 'agent-1', title: 'Test Agent' },
      },
    }),
}));
vi.mock('@/store/device', () => ({
  useDeviceList: () => ({
    data: state.devices,
    error: undefined,
    isConfirmed: true,
    mutate: vi.fn(),
  }),
}));
vi.mock('@/store/serverConfig', () => ({
  serverConfigSelectors: {
    enableManagedCloudDevice: (s: { enableManagedCloudDevice: boolean }) =>
      s.enableManagedCloudDevice,
  },
  useServerConfigStore: (selector: (s: { enableManagedCloudDevice: boolean }) => unknown) =>
    selector({ enableManagedCloudDevice: state.enableManagedCloudDevice }),
}));
vi.mock('@/store/user', () => ({
  useUserStore: () => 'user-1',
}));
vi.mock('@/store/user/selectors', () => ({
  userProfileSelectors: {
    userId: () => 'user-1',
  },
}));

describe('AgentEnvironmentPanel', () => {
  beforeEach(() => {
    state.devices = [];
    state.enableManagedCloudDevice = false;
    state.selectExecutionTarget.mockReset().mockResolvedValue(true);
  });

  it('hides cloud host and cloud sandbox modes when managed cloud devices are unavailable', () => {
    render(
      <AgentEnvironmentPanel
        agentId="agent-1"
        isPending={false}
        isSelectable={true}
        target="auto"
      />,
    );

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(screen.getByText('chat:heteroAgent.executionTarget.auto')).toBeInTheDocument();
    expect(screen.getByText('settingAgent.envPage.modes.device.title')).toBeInTheDocument();
    expect(screen.queryByText('settingAgent.envPage.modes.cloud.title')).toBeNull();
    expect(screen.queryByText('settingAgent.envPage.modes.sandbox.title')).toBeNull();
    expect(screen.queryByText('settingAgent.envPage.cloud.emptyTitle')).toBeNull();
  });

  it('falls back to auto when a builtin agent has a legacy sandbox target', () => {
    render(
      <AgentEnvironmentPanel
        agentId="agent-1"
        isPending={false}
        isSelectable={true}
        target="sandbox"
      />,
    );

    const autoCard = screen.getByText('chat:heteroAgent.executionTarget.auto').closest('button');
    expect(autoCard).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByText('settingAgent.envPage.modes.sandbox.title')).toBeNull();
  });

  it('falls back to device when a heterogeneous agent has a legacy sandbox target', () => {
    render(
      <AgentEnvironmentPanel
        agentId="agent-1"
        isPending={false}
        isSelectable={true}
        providerType="claude-code"
        target="sandbox"
      />,
    );

    const deviceCard = screen
      .getByText('settingAgent.envPage.modes.device.title')
      .closest('button');
    expect(deviceCard).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('settingAgent.envPage.device.listTitle')).toBeInTheDocument();
  });

  it('shows cloud host mode when managed cloud device creation is enabled, while still hiding sandbox', () => {
    state.enableManagedCloudDevice = true;

    render(
      <AgentEnvironmentPanel
        agentId="agent-1"
        isPending={false}
        isSelectable={true}
        target="auto"
      />,
    );

    expect(screen.getByText('settingAgent.envPage.modes.cloud.title')).toBeInTheDocument();
    expect(screen.queryByText('settingAgent.envPage.modes.sandbox.title')).toBeNull();
  });
});
