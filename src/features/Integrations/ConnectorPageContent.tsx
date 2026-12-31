'use client';

import { Flexbox } from '@lobehub/ui';
import { type ComponentType, memo } from 'react';

import type { ConnectorPageId } from './connectorPage';
import RepositoryAccess from './Github/RepositoryAccess';
import WorkspaceAccess from './Linear/WorkspaceAccess';

const CONTENT: Record<ConnectorPageId, { Access: ComponentType }> = {
  github: {
    Access: RepositoryAccess,
  },
  linear: {
    Access: WorkspaceAccess,
  },
};

/** The integration half of a connector page. */
const ConnectorPageContent = memo<{ identifier: ConnectorPageId }>(({ identifier }) => {
  const { Access } = CONTENT[identifier];

  return (
    <Flexbox gap={16}>
      <Access />
    </Flexbox>
  );
});

ConnectorPageContent.displayName = 'ConnectorPageContent';

export default ConnectorPageContent;
