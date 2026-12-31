// @vitest-environment node
import type * as BusinessConst from '@lobechat/business-const';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.setConfig({ testTimeout: 30_000 });

vi.mock('@/utils/server/routeVariants', () => ({
  RouteVariants: {
    getLocale: vi.fn().mockResolvedValue('en-US'),
  },
}));

const loadGenerateMetadata = async (
  branding?: Partial<Record<'BRANDING_LOGO_URL' | 'BRANDING_NAME' | 'ORG_NAME', string>>,
) => {
  vi.resetModules();
  if (branding) {
    vi.doMock('@lobechat/business-const', async (importOriginal) => ({
      ...(await importOriginal<typeof BusinessConst>()),
      ...branding,
    }));
    await import('@lobechat/business-const');
  }
  return (await import('@/app/[variants]/metadata')).generateMetadata;
};

describe('variants generateMetadata icons fallback', () => {
  afterEach(() => {
    vi.doUnmock('@lobechat/business-const');
    vi.resetModules();
  });

  it('keeps default favicon icons when custom branding has empty BRANDING_LOGO_URL', async () => {
    const generateMetadata = await loadGenerateMetadata();
    const metadata = await generateMetadata({
      params: Promise.resolve({ variants: 'en-US' }),
    } as any);

    expect(metadata.icons).toEqual(
      expect.objectContaining({
        apple: '/apple-touch-icon.png?v=1',
        icon: expect.stringMatching(/^\/favicon/),
        shortcut: expect.stringMatching(/^\/favicon-32x32/),
      }),
    );
    expect(metadata.openGraph.siteName).toBe('Lobe.mz');
    expect(metadata.title.template).toBe('%s · Lobe.mz');
  });

  it('uses BRANDING_LOGO_URL as icons when non-empty under custom branding', async () => {
    const generateMetadata = await loadGenerateMetadata({
      BRANDING_LOGO_URL: 'https://example.com/favicon.png',
      BRANDING_NAME: 'Lobe.mz',
    });
    const metadata = await generateMetadata({
      params: Promise.resolve({ variants: 'en-US' }),
    } as any);

    expect(metadata.icons).toBe('https://example.com/favicon.png');
  });
});
