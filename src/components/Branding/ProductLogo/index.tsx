'use client';

import { BRANDING_LOGO_URL } from '@lobechat/business-const';
import { type LobeHubProps } from '@lobehub/ui/brand';
import { LobeHub } from '@lobehub/ui/brand';
import { memo } from 'react';

import { isCustomBranding } from '@/const/version';

import CustomLogo from './Custom';

interface ProductLogoProps extends LobeHubProps {
  height?: number;
  width?: number;
}

export const ProductLogo = memo<ProductLogoProps>((props) => {
  if (isCustomBranding) {
    if (!BRANDING_LOGO_URL && props.type !== 'text' && props.type !== 'combine') {
      return <LobeHub {...props} />;
    }

    return <CustomLogo {...props} />;
  }

  return <LobeHub {...props} />;
});
