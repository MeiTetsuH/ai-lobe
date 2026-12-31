/**
 * @vitest-environment happy-dom
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import StatusPage from './index';

const navigateMock = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
  }),
}));

vi.mock('@/features/Workspace/useWorkspaceAwareNavigate', () => ({
  useWorkspaceAwareNavigate: () => navigateMock,
}));

describe('Community Group Agent StatusPage', () => {
  it.each(['unpublished', 'archived', 'deprecated'] as const)(
    'omits support@lobehub.com text and mailto for %s status',
    (status) => {
      navigateMock.mockReset();

      const { container } = render(<StatusPage status={status} />);

      expect(container.textContent).not.toContain('support@lobehub.com');
      expect(container.innerHTML).not.toContain('mailto:');
      expect(container.querySelectorAll('a')).toHaveLength(0);

      fireEvent.click(screen.getByText('assistants.status.backToMarket'));
      expect(navigateMock).toHaveBeenCalledWith('/marketplace');
    },
  );
});
