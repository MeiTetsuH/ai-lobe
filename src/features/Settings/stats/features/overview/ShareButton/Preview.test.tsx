import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Preview from './Preview';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/components/Branding', () => ({
  ProductLogo: () => <div data-testid="product-logo" />,
}));

vi.mock('@/features/User/UserAvatar', () => ({
  default: () => <div data-testid="user-avatar" />,
}));

vi.mock('../../visualization/AiHeatmaps', () => ({
  default: () => <div data-testid="ai-heatmaps" />,
}));

vi.mock('../TotalMessages', () => ({
  default: () => <div data-testid="total-messages" />,
}));

vi.mock('../TotalTokens', () => ({
  default: () => <div data-testid="total-tokens" />,
}));

describe('Stats ShareButton Preview', () => {
  it('renders stats preview without the official app.lobehub.com footer URL', () => {
    render(<Preview />);

    expect(screen.getByText('stats.share.title')).toBeInTheDocument();
    expect(screen.queryByText(/lobehub\.com/i)).not.toBeInTheDocument();
  });
});
