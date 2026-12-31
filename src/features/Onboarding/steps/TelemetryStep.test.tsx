import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useUserStore } from '@/store/user';

import TelemetryStep from './TelemetryStep';

vi.mock('@/components/Branding', () => ({
  ProductLogo: () => <div data-testid="product-logo" />,
}));

vi.mock('@lobehub/ui/awesome', () => ({
  TypewriterEffect: ({ sentences }: { sentences: string[] }) => <span>{sentences[0]}</span>,
}));

vi.mock('@lobehub/ui/chat', () => ({
  LoadingDots: () => null,
}));

const initialUserStoreState = useUserStore.getState();

afterEach(() => {
  cleanup();
  useUserStore.setState(initialUserStoreState, true);
});

describe('Onboarding TelemetryStep', () => {
  it('renders without telemetry toggle or official privacy/terms links and always disables telemetry on continue', () => {
    const updateGeneralConfig = vi.fn();
    const onNext = vi.fn();

    useUserStore.setState({ updateGeneralConfig });

    render(<TelemetryStep onNext={onNext} />);

    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryByText('telemetry.rows.privacy.title')).toBeNull();

    const button = screen.getByRole('button', { name: 'telemetry.next' });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(updateGeneralConfig).toHaveBeenCalledTimes(1);
    expect(updateGeneralConfig).toHaveBeenCalledWith({ telemetry: false });
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
