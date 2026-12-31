'use client';

import { BRANDING_URL } from '@lobechat/business-const';
import { createStaticStyles, Text } from '@lobehub/ui';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

const styles = createStaticStyles(({ css, cssVar }) => ({
  link: css`
    cursor: pointer;
    color: inherit;

    &:visited {
      color: ${cssVar.colorLinkActive};
    }
  `,
}));

const AuthFooterLinks = memo(() => {
  const { t } = useTranslation('auth');
  const termsUrl = BRANDING_URL.terms;
  const privacyUrl = BRANDING_URL.privacy;

  if (!termsUrl && !privacyUrl) return null;

  return (
    <Text align={'center'} fontSize={13} type={'secondary'}>
      {termsUrl && (
        <a className={styles.link} href={termsUrl} rel="noopener noreferrer" target="_blank">
          {t('footer.terms')}
        </a>
      )}
      {termsUrl && privacyUrl && <span style={{ marginInline: 8 }}>·</span>}
      {privacyUrl && (
        <a className={styles.link} href={privacyUrl} rel="noopener noreferrer" target="_blank">
          {t('footer.privacy')}
        </a>
      )}
    </Text>
  );
});

export default AuthFooterLinks;
