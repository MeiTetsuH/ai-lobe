/**
 * @vitest-environment happy-dom
 */
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import DeviceField from './DeviceField';

const mocks = vi.hoisted(() => ({
  isDesktop: false,
}));

vi.mock('@lobechat/const', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  get isDesktop() {
    return mocks.isDesktop;
  },
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/features/ExecutionTargetPicker', () => ({
  ExecutionTargetIcon: ({ target }: { target: string }) => <span data-testid={`icon-${target}`} />,
}));

vi.mock('@/styles/density', () => ({
  useDensityTokens: () => ({
    fontSize: 14,
    lineHeight: 20,
    spaceXs: 4,
  }),
}));

describe('DeviceField', () => {
  beforeEach(() => {
    mocks.isDesktop = false;
  });

  it('hides the device picker on the web when auto is the only remaining option', () => {
    const { container } = render(
      <DeviceField cloudHost={{ state: 'hidden' }} value="auto" onChange={vi.fn()} />,
    );

    expect(container.firstChild).toBeNull();
    expect(screen.queryByText('settingAgent.device.sandbox.title')).toBeNull();
    expect(screen.queryByText('settingAgent.device.sandbox.free')).toBeNull();
  });

  it('renders auto and local on desktop without the cloud sandbox option or free badge', () => {
    mocks.isDesktop = true;

    render(<DeviceField cloudHost={{ state: 'hidden' }} value="local" onChange={vi.fn()} />);

    expect(screen.getByText('settingAgent.device.auto.title')).toBeInTheDocument();
    expect(screen.getByText('settingAgent.device.local.title')).toBeInTheDocument();
    expect(screen.queryByText('settingAgent.device.sandbox.title')).toBeNull();
    expect(screen.queryByText('settingAgent.device.sandbox.free')).toBeNull();
  });
});
