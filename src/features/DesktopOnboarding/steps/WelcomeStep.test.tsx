import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import WelcomeStep from './WelcomeStep';

const updateGeneralConfigMock = vi.hoisted(() => vi.fn());

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'en-US' },
    t: (key: string) => key,
  }),
}));

vi.mock('@/components/Branding', () => ({
  ProductLogo: () => <div data-testid="product-logo" />,
}));

vi.mock('@/store/user', () => ({
  useUserStore: (
    selector: (s: { updateGeneralConfig: typeof updateGeneralConfigMock }) => unknown,
  ) => selector({ updateGeneralConfig: updateGeneralConfigMock }),
}));

describe('DesktopOnboarding WelcomeStep', () => {
  it('sets telemetry to false when advancing to the next step', () => {
    const onNext = vi.fn();

    render(<WelcomeStep onNext={onNext} />);
    fireEvent.click(screen.getByRole('button', { name: 'telemetry.next' }));

    expect(updateGeneralConfigMock).toHaveBeenCalledWith({ telemetry: false });
    expect(onNext).toHaveBeenCalledOnce();
  });
});
