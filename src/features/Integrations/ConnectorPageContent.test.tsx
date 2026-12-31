import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ConnectorPageContent from './ConnectorPageContent';

vi.mock('./Github/RepositoryAccess', () => ({
  default: () => <div data-testid="github-repository-access" />,
}));

vi.mock('./Linear/WorkspaceAccess', () => ({
  default: () => <div data-testid="linear-workspace-access" />,
}));

describe('ConnectorPageContent', () => {
  it('renders GitHub repository access without official LobeHub docs links', () => {
    const { container } = render(<ConnectorPageContent identifier="github" />);

    expect(screen.getByTestId('github-repository-access')).toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();
  });

  it('renders Linear workspace access without official LobeHub docs links', () => {
    const { container } = render(<ConnectorPageContent identifier="linear" />);

    expect(screen.getByTestId('linear-workspace-access')).toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();
  });
});
