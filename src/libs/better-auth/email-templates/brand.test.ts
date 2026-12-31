import type * as BusinessConst from '@lobechat/business-const';
import { afterEach, describe, expect, it, vi } from 'vitest';

const loadBrand = async (
  branding?: Partial<Record<'BRANDING_LOGO_URL' | 'BRANDING_NAME', string>>,
) => {
  vi.resetModules();
  if (branding) {
    vi.doMock('@lobechat/business-const', async (importOriginal) => ({
      ...(await importOriginal<typeof BusinessConst>()),
      ...branding,
    }));
    await import('@lobechat/business-const');
  }
  return import('./brand');
};

afterEach(() => {
  vi.doUnmock('@lobechat/business-const');
  vi.resetModules();
});

describe('getEmailBrandMarkHtml', () => {
  it('omits the img tag when custom branding has an empty BRANDING_LOGO_URL', async () => {
    const { getEmailBrandMarkHtml } = await loadBrand();

    const html = getEmailBrandMarkHtml();
    expect(html).toBe('');
    expect(html).not.toContain('<img');
  });

  it('uses an explicit app logoUrl when provided', async () => {
    const { getEmailBrandMarkHtml } = await loadBrand();

    const html = getEmailBrandMarkHtml('https://cdn.example.com/app.png');
    expect(html).toContain('<img src="https://cdn.example.com/app.png"');
  });

  it('uses BRANDING_LOGO_URL when configured under custom branding', async () => {
    const { getEmailBrandMarkHtml } = await loadBrand({
      BRANDING_LOGO_URL: 'https://cdn.example.com/brand.png',
      BRANDING_NAME: 'Lobe.mz',
    });

    const html = getEmailBrandMarkHtml();
    expect(html).toContain('<img src="https://cdn.example.com/brand.png"');
  });
});
