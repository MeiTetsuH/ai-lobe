'use client';

import { BRANDING_URL } from '@lobechat/business-const';
import { Checkbox, confirmModal, createStaticStyles, Text } from '@lobehub/ui';
import { memo, useCallback, useSyncExternalStore } from 'react';
import { Trans, useTranslation } from 'react-i18next';

/**
 * Remembers that the user already accepted the terms & privacy policy on this
 * browser, so returning users are not asked to confirm again on every sign-in.
 */
const AGREEMENT_ACCEPTED_KEY = 'lobehub:auth:agreement-accepted:v1';
const agreementListeners = new Set<() => void>();

const hasCustomLegalUrls = () => Boolean(BRANDING_URL.privacy || BRANDING_URL.terms);

const readStoredAgreement = () => {
  try {
    return localStorage.getItem(AGREEMENT_ACCEPTED_KEY) === 'true';
  } catch {
    return false;
  }
};

const getServerAgreementSnapshot = () => false;

const subscribeAgreement = (listener: () => void) => {
  agreementListeners.add(listener);
  return () => {
    agreementListeners.delete(listener);
  };
};

const persistAgreement = (accepted: boolean) => {
  try {
    if (accepted) {
      localStorage.setItem(AGREEMENT_ACCEPTED_KEY, 'true');
    } else {
      localStorage.removeItem(AGREEMENT_ACCEPTED_KEY);
    }
  } catch {
    // Ignore localStorage errors (e.g., quota exceeded, private mode)
  }

  for (const listener of agreementListeners) {
    listener();
  }
};

const styles = createStaticStyles(({ css, cssVar }) => ({
  link: css`
    cursor: pointer;
    color: inherit;
    text-decoration: underline;

    &:active,
    &:focus,
    &:hover,
    &:visited {
      text-decoration: underline;
    }

    &:visited {
      color: ${cssVar.colorLinkActive};
    }
  `,
}));

type AuthAgreementProps =
  | {
      checked: boolean;
      onChange: (checked: boolean) => void;
    }
  | {
      checked?: undefined;
      onChange?: undefined;
    };

interface AgreementTextProps {
  i18nKey: 'agreement.checkbox' | 'agreement.confirm.content' | 'footer.agreement';
}

type ContinueWithAgreement = () => void;
type RequestAgreementConfirmation = (onConfirm: ContinueWithAgreement) => void;

const AgreementText = memo<AgreementTextProps>(({ i18nKey }) => {
  const { t: translate } = useTranslation('auth');
  const privacyUrl = BRANDING_URL.privacy;
  const termsUrl = BRANDING_URL.terms;

  return (
    <Trans
      i18nKey={i18nKey}
      ns={'auth'}
      components={{
        privacy: privacyUrl ? (
          <a className={styles.link} href={privacyUrl} rel="noopener noreferrer" target="_blank">
            {translate('footer.privacy')}
          </a>
        ) : (
          <span>{translate('footer.privacy')}</span>
        ),
        terms: termsUrl ? (
          <a className={styles.link} href={termsUrl} rel="noopener noreferrer" target="_blank">
            {translate('footer.terms')}
          </a>
        ) : (
          <span>{translate('footer.terms')}</span>
        ),
      }}
    />
  );
});

export const useAuthAgreement = (requestConfirmation?: RequestAgreementConfirmation) => {
  const { t } = useTranslation(['auth', 'common']);
  const requireAgreement = hasCustomLegalUrls();
  // Keep server snapshot unchecked so a prerendered document matches its initial checkbox.
  const storedAgreementChecked = useSyncExternalStore(
    subscribeAgreement,
    readStoredAgreement,
    getServerAgreementSnapshot,
  );
  const agreementChecked = !requireAgreement || storedAgreementChecked;

  const setAgreementChecked = useCallback(
    (checked: boolean) => {
      if (!requireAgreement) return;

      persistAgreement(checked);
    },
    [requireAgreement],
  );

  const showConfirmation = useCallback(
    (onConfirm: ContinueWithAgreement) => {
      if (requestConfirmation) {
        requestConfirmation(onConfirm);
        return;
      }

      confirmModal({
        cancelText: t('cancel', { ns: 'common' }),
        content: <AgreementText i18nKey={'agreement.confirm.content'} />,
        okButtonProps: { autoFocus: true },
        okText: t('agreement.confirm.ok', { ns: 'auth' }),
        onOk: onConfirm,
        title: t('agreement.confirm.title', { ns: 'auth' }),
      });
    },
    [requestConfirmation, t],
  );

  const continueWithAgreement = useCallback(
    (continueAction: ContinueWithAgreement) => {
      if (agreementChecked) {
        continueAction();
        return;
      }

      showConfirmation(() => {
        setAgreementChecked(true);
        continueAction();
      });
    },
    [agreementChecked, setAgreementChecked, showConfirmation],
  );

  return { agreementChecked, continueWithAgreement, setAgreementChecked };
};

const AuthAgreement = memo<AuthAgreementProps>(({ checked, onChange }) => {
  if (!hasCustomLegalUrls()) return null;

  if (checked === undefined || onChange === undefined) {
    return (
      <Text fontSize={13} style={{ display: 'block', marginBlockStart: 8 }} type={'secondary'}>
        <AgreementText i18nKey={'footer.agreement'} />
      </Text>
    );
  }

  return (
    <Checkbox
      checked={checked}
      size={16}
      style={{ alignItems: 'flex-start', marginBlockEnd: 12, width: '100%' }}
      styles={{ checkbox: { marginBlockStart: 2 } }}
      textProps={{ fontSize: 13, type: 'secondary' }}
      onChange={onChange}
    >
      <AgreementText i18nKey={'agreement.checkbox'} />
    </Checkbox>
  );
});

export default AuthAgreement;
