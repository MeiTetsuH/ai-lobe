import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import WorkspaceStorageContent from './index';

vi.mock('@/business/client/hooks/useTransferAgentsFormItem', () => ({
  useTransferAgentsFormItem: () => undefined,
}));

afterEach(() => {
  cleanup();
});

describe('WorkspaceStorageContent', () => {
  it('renders storage actions without the analytics telemetry group', () => {
    render(<WorkspaceStorageContent />);

    expect(screen.getByText('storage.actions.title')).toBeInTheDocument();
    expect(screen.queryByText('analytics.title')).toBeNull();
    expect(screen.queryByText('workspaceSetting.storage.telemetry.title')).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
  });
});
