import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import LinkIconPreview from './LinkIconPreview';

const renderedNodes: Array<Record<string, unknown>> = [];

vi.mock('react-i18next', () => ({
  Trans: ({ components }: { components: Record<string, ReactNode> }) => (
    <div>
      {components.repo}
      {components.site}
    </div>
  ),
}));

vi.mock('@/features/EntityLink', () => ({
  EntityLinkRender: ({ node }: { node: { properties: Record<string, unknown> } }) => {
    renderedNodes.push(node.properties);
    return <a href={String(node.properties.linkHref)}>{String(node.properties.linkLabel)}</a>;
  },
}));

describe('LinkIconPreview', () => {
  it('uses neutral example URLs instead of official LobeHub URLs', () => {
    renderedNodes.length = 0;
    const { container } = render(<LinkIconPreview />);

    expect(renderedNodes).toEqual([
      {
        linkDomain: undefined,
        linkHref: 'https://github.com/example/project',
        linkKind: 'github',
        linkLabel: 'example/project',
      },
      {
        linkDomain: 'example.com',
        linkHref: 'https://example.com',
        linkKind: 'generic',
        linkLabel: 'example.com',
      },
    ]);
    expect(container.innerHTML.toLowerCase()).not.toContain('lobehub');
  });
});
