/**
 * @vitest-environment happy-dom
 */
import type * as BusinessConst from '@lobechat/business-const';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ProductLogo } from './index';

const assertNoEmptyImgSrc = (container: HTMLElement) => {
  const images = container.querySelectorAll('img');
  for (const img of images) {
    expect(img.getAttribute('src')).toBeTruthy();
  }
};

describe('ProductLogo', () => {
  afterEach(() => {
    vi.doUnmock('@lobechat/business-const');
    vi.resetModules();
  });

  it('renders Lobe.mz with nowrap styling for type="text" and no img', () => {
    const { container } = render(<ProductLogo size={32} type={'text'} />);

    const brand = screen.getByText('Lobe.mz');
    expect(brand).toBeInTheDocument();
    expect(brand.style.whiteSpace).toBe('nowrap');
    expect(container.querySelectorAll('img')).toHaveLength(0);
  });

  it('renders Lobe.mz alongside the built-in icon mark for type="combine" when BRANDING_LOGO_URL is empty', () => {
    const { container } = render(<ProductLogo size={32} type={'combine'} />);

    expect(screen.getByText('Lobe.mz')).toBeInTheDocument();
    assertNoEmptyImgSrc(container);
    expect(container.querySelector('img, svg')).not.toBeNull();
  });

  it.each([undefined, '3d', 'flat', 'mono'] as const)(
    'falls back to built-in mark without rendering empty img src for type=%s when BRANDING_LOGO_URL is empty',
    (type) => {
      const { container } = render(<ProductLogo size={32} type={type} />);

      assertNoEmptyImgSrc(container);
      expect(container.querySelector('img, svg')).not.toBeNull();
    },
  );

  it('renders custom image logo when BRANDING_LOGO_URL is configured', async () => {
    vi.resetModules();
    vi.doMock('@lobechat/business-const', async (importOriginal) => ({
      ...(await importOriginal<typeof BusinessConst>()),
      BRANDING_LOGO_URL: 'https://example.com/custom-logo.png',
      BRANDING_NAME: 'Lobe.mz',
    }));
    await import('@lobechat/business-const');

    const { ProductLogo: CustomProductLogo } = await import('./index');
    const { container } = render(<CustomProductLogo size={32} type={'combine'} />);

    expect(screen.getByText('Lobe.mz')).toBeInTheDocument();
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toBe('https://example.com/custom-logo.png');
    expect(img?.getAttribute('alt')).toBe('Lobe.mz');
  });
});
