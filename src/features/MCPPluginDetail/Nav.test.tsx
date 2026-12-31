/**
 * @vitest-environment happy-dom
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DetailProvider } from './DetailProvider';
import Nav from './Nav';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/store/tool', () => ({
  useToolStore: () => undefined,
}));

describe('MCPPluginDetail Nav', () => {
  it('omits the official Discord link while keeping third-party plugin GitHub source and issue links', () => {
    const { container } = render(
      <DetailProvider
        config={{
          github: { url: 'https://github.com/example/my-mcp-server' },
          identifier: 'example-mcp',
        }}
      >
        <Nav />
      </DetailProvider>,
    );

    const links = Array.from(container.querySelectorAll('a'));
    const hrefs = links.map((link) => link.getAttribute('href'));

    expect(hrefs).toEqual([
      'https://github.com/example/my-mcp-server',
      'https://github.com/example/my-mcp-server/issues',
    ]);
    expect(screen.queryByText('mcp.details.nav.needHelp')).toBeNull();
    expect(screen.getByText('mcp.details.nav.viewSourceCode')).toBeTruthy();
    expect(screen.getByText('mcp.details.nav.reportIssue')).toBeTruthy();
  });

  it('renders no external links when the plugin has no GitHub URL', () => {
    const { container } = render(
      <DetailProvider config={{ identifier: 'example-mcp' }}>
        <Nav />
      </DetailProvider>,
    );

    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(screen.queryByText('mcp.details.nav.needHelp')).toBeNull();
  });

  it('renders no external links inside modal mode', () => {
    const { container } = render(
      <DetailProvider
        config={{
          github: { url: 'https://github.com/example/my-mcp-server' },
          identifier: 'example-mcp',
        }}
      >
        <Nav inModal />
      </DetailProvider>,
    );

    expect(container.querySelectorAll('a')).toHaveLength(0);
  });
});
