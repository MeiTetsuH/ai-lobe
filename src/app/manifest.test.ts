// @vitest-environment node
import { BRANDING_NAME } from '@lobechat/business-const';
import { afterEach, describe, expect, it, vi } from 'vitest';

import manifest from './manifest';

describe('manifest', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses BRANDING_NAME and valid local icons in development mode', async () => {
    vi.stubEnv('NODE_ENV', 'development');

    const result = await manifest();

    expect(result.name).toBe(BRANDING_NAME);
    expect(result.short_name).toBe(BRANDING_NAME);
    expect(result.description).toBe(`${BRANDING_NAME} Development`);
    expect(result.icons).toEqual([
      {
        sizes: '192x192',
        src: '/app-icons/icon-192x192.png',
        type: 'image/png',
      },
    ]);
  });

  it('keeps default local PWA icons and omits upstream screenshots when custom branded without a logo URL', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    const result = (await manifest()) as Record<string, any>;

    expect(result.name).toBe(BRANDING_NAME);
    expect(result.short_name).toBe(BRANDING_NAME);
    expect(result.id).toBe('lobe-mz');
    expect(result.screenshots).toEqual([]);
    expect(result.icons.length).toBeGreaterThan(0);
    for (const icon of result.icons) {
      expect(icon.src).toBeTruthy();
      expect(icon.src).toMatch(/^\/app-icons\//);
    }
  });
});
