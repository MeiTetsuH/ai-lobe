/**
 * @vitest-environment happy-dom
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import LocalOnlyGuide from './LocalOnlyGuide';

const mountImperativeMock = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/components/ImperativeMount', () => ({
  mountImperative: (...args: unknown[]) => mountImperativeMock(...args),
}));

vi.mock('@/features/DeviceManager', () => ({
  DeviceConnectModal: () => null,
}));

describe('MCP LocalOnlyGuide', () => {
  it('omits the official desktop download external link while keeping the CLI connect action', () => {
    mountImperativeMock.mockReset();

    const { container } = render(<LocalOnlyGuide />);

    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(screen.queryByText('mcp.details.localOnly.downloadDesktop')).toBeNull();
    expect(screen.getByText('mcp.details.localOnly.title')).toBeTruthy();

    fireEvent.click(screen.getByText('mcp.details.localOnly.connectCli'));
    expect(mountImperativeMock).toHaveBeenCalledTimes(1);
  });
});
