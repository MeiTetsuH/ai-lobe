import type * as BusinessConst from '@lobechat/business-const';
import * as BaseUI from '@lobehub/ui';
import { useForm } from '@lobehub/ui/form';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SignInEmailStep } from '@/features/Auth/SignIn/SignInEmailStep';

import AuthAgreement, { useAuthAgreement } from './AuthAgreement';
import AuthFooterLinks from './AuthFooterLinks';

const brandingUrlMock = vi.hoisted(() => ({
  privacy: undefined as string | undefined,
  terms: undefined as string | undefined,
}));

vi.mock('@lobechat/business-const', async (importOriginal) => {
  const actual = await importOriginal<typeof BusinessConst>();

  return {
    ...actual,
    BRANDING_URL: {
      ...actual.BRANDING_URL,
      get privacy() {
        return brandingUrlMock.privacy;
      },
      get terms() {
        return brandingUrlMock.terms;
      },
    },
  };
});

interface TransMockProps {
  components?: Record<string, ReactElement>;
  i18nKey: string;
}

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal()),
  Trans: ({ components, i18nKey }: TransMockProps) => (
    <>
      {i18nKey}
      {components?.terms}
      {components?.privacy}
    </>
  ),
}));

afterEach(() => {
  brandingUrlMock.privacy = undefined;
  brandingUrlMock.terms = undefined;
  vi.restoreAllMocks();
  localStorage.clear();
});

const enableCustomLegalUrls = () => {
  brandingUrlMock.privacy = 'https://example.com/privacy';
  brandingUrlMock.terms = 'https://example.com/terms';
};

const expectLinksToOpenInNewTabs = () => {
  const links = screen.getAllByRole('link');

  expect(links).toHaveLength(2);
  for (const link of links) {
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.getAttribute('href')).toMatch(/^https:\/\/example\.com\/(terms|privacy)$/);
  }
};

describe('AuthAgreement', () => {
  it('renders nothing when no custom legal URLs are configured', () => {
    const passive = render(<AuthAgreement />);
    expect(passive.container).toBeEmptyDOMElement();

    const active = render(<AuthAgreement checked={false} onChange={vi.fn()} />);
    expect(active.container).toBeEmptyDOMElement();
  });

  it('should keep the passive agreement visible and open custom links in new tabs', () => {
    enableCustomLegalUrls();
    render(<AuthAgreement />);

    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByText('footer.agreement')).toBeTruthy();
    expectLinksToOpenInNewTabs();
  });

  it('should use the active agreement copy with the checkbox when custom legal URLs exist', () => {
    enableCustomLegalUrls();
    render(<AuthAgreement checked={false} onChange={vi.fn()} />);

    expect(screen.getByRole('checkbox')).toBeTruthy();
    expect(screen.getByText('agreement.checkbox')).toBeTruthy();
    expectLinksToOpenInNewTabs();
  });
});

describe('SignInEmailStep', () => {
  it.each(['', 'invalid@', 'user@example.com'])(
    'should not validate or submit email %j when choosing OAuth',
    async (email) => {
      const onSubmit = vi.fn();
      const onSocialSignIn = vi.fn();
      const TestSignInEmailStep = () => {
        const form = useForm({ initialValues: { email }, onSubmit });

        return (
          <SignInEmailStep
            agreementChecked
            serverConfigInit
            continueWithAgreement={(next) => next()}
            form={form}
            isSocialOnly={false}
            loading={false}
            oAuthSSOProviders={['google']}
            passkeyLoading={null}
            setAgreementChecked={vi.fn()}
            showLegacyPasskey={false}
            showPasskey={false}
            socialLoading={null}
            onGoToSignup={vi.fn()}
            onPasskeySignIn={vi.fn()}
            onResetEmail={vi.fn()}
            onSetPassword={vi.fn()}
            onSocialSignIn={onSocialSignIn}
          />
        );
      };

      render(<TestSignInEmailStep />);
      const input = screen.getByRole('textbox');
      await act(async () => {
        fireEvent.blur(input);
        fireEvent.click(screen.getByRole('button', { name: /Google/ }));
      });

      expect(onSocialSignIn).toHaveBeenCalledExactlyOnceWith('google');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(input).not.toHaveAttribute('aria-invalid', 'true');

      fireEvent.click(screen.getByRole('button', { name: 'betterAuth.signin.nextStep' }));
      await waitFor(() => {
        if (email === 'user@example.com') {
          expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ email });
        } else {
          expect(input).toHaveAttribute('aria-invalid', 'true');
          expect(onSubmit).not.toHaveBeenCalled();
        }
      });
    },
  );

  it('bypasses agreement confirmation before social sign-in when no custom legal URLs exist', () => {
    const confirmSpy = vi.spyOn(BaseUI, 'confirmModal');
    const onSocialSignIn = vi.fn();

    const TestSignInEmailStep = () => {
      const form = useForm<{ email: string }>();
      const { agreementChecked, continueWithAgreement, setAgreementChecked } = useAuthAgreement();

      return (
        <SignInEmailStep
          disableEmailPassword
          serverConfigInit
          agreementChecked={agreementChecked}
          continueWithAgreement={continueWithAgreement}
          form={form}
          isSocialOnly={false}
          loading={false}
          oAuthSSOProviders={['google']}
          passkeyLoading={null}
          setAgreementChecked={setAgreementChecked}
          showLegacyPasskey={false}
          showPasskey={false}
          socialLoading={null}
          onGoToSignup={vi.fn()}
          onPasskeySignIn={vi.fn()}
          onResetEmail={vi.fn()}
          onSetPassword={vi.fn()}
          onSocialSignIn={onSocialSignIn}
        />
      );
    };

    render(<TestSignInEmailStep />);
    fireEvent.click(screen.getByRole('button', { name: /Google/ }));

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onSocialSignIn).toHaveBeenCalledExactlyOnceWith('google');
  });

  it('should confirm the agreement before social sign-in when custom legal URLs exist', async () => {
    enableCustomLegalUrls();
    let confirmAgreement: (() => Promise<void>) | (() => void) | undefined;
    vi.spyOn(BaseUI, 'confirmModal').mockImplementation(({ onOk }) => {
      confirmAgreement = onOk;
      return { close: vi.fn(), destroy: vi.fn() };
    });
    const onSocialSignIn = vi.fn();

    const TestSignInEmailStep = () => {
      const form = useForm<{ email: string }>();
      const { agreementChecked, continueWithAgreement, setAgreementChecked } = useAuthAgreement();

      return (
        <SignInEmailStep
          disableEmailPassword
          serverConfigInit
          agreementChecked={agreementChecked}
          continueWithAgreement={continueWithAgreement}
          form={form}
          isSocialOnly={false}
          loading={false}
          oAuthSSOProviders={['google']}
          passkeyLoading={null}
          setAgreementChecked={setAgreementChecked}
          showLegacyPasskey={false}
          showPasskey={false}
          socialLoading={null}
          onGoToSignup={vi.fn()}
          onPasskeySignIn={vi.fn()}
          onResetEmail={vi.fn()}
          onSetPassword={vi.fn()}
          onSocialSignIn={onSocialSignIn}
        />
      );
    };

    render(<TestSignInEmailStep />);
    fireEvent.click(screen.getByRole('button', { name: /Google/ }));

    expect(BaseUI.confirmModal).toHaveBeenCalledOnce();
    expect(onSocialSignIn).not.toHaveBeenCalled();

    await act(async () => {
      await confirmAgreement?.();
    });

    expect(onSocialSignIn).toHaveBeenCalledWith('google');
  });
});

describe('AuthFooterLinks', () => {
  it('renders nothing when no custom legal URLs are configured', () => {
    const { container } = render(<AuthFooterLinks />);

    expect(container).toBeEmptyDOMElement();
  });

  it('should open configured custom links in new tabs', () => {
    enableCustomLegalUrls();
    render(<AuthFooterLinks />);

    expectLinksToOpenInNewTabs();
  });
});

describe('useAuthAgreement', () => {
  it('auto-accepts and skips confirmation when no custom legal URLs exist', () => {
    const requestConfirmation = vi.fn();
    const continueAction = vi.fn();
    const { result } = renderHook(() => useAuthAgreement(requestConfirmation));

    expect(result.current.agreementChecked).toBe(true);

    act(() => {
      result.current.continueWithAgreement(continueAction);
    });

    expect(requestConfirmation).not.toHaveBeenCalled();
    expect(continueAction).toHaveBeenCalledOnce();
  });

  it('should keep the agreement unchecked when confirmation is cancelled', () => {
    enableCustomLegalUrls();
    const requestConfirmation = vi.fn();
    const continueAction = vi.fn();
    const { result } = renderHook(() => useAuthAgreement(requestConfirmation));

    act(() => {
      result.current.continueWithAgreement(continueAction);
    });

    expect(result.current.agreementChecked).toBe(false);
    expect(requestConfirmation).toHaveBeenCalledOnce();
    expect(continueAction).not.toHaveBeenCalled();
  });

  it('should check the agreement and reuse consent after confirmation', () => {
    enableCustomLegalUrls();
    const requestConfirmation = vi.fn((onConfirm: () => void) => onConfirm());
    const continueAction = vi.fn();
    const { result } = renderHook(() => useAuthAgreement(requestConfirmation));

    act(() => {
      result.current.continueWithAgreement(continueAction);
    });

    expect(result.current.agreementChecked).toBe(true);

    act(() => {
      result.current.continueWithAgreement(continueAction);
    });

    expect(requestConfirmation).toHaveBeenCalledOnce();
    expect(continueAction).toHaveBeenCalledTimes(2);
  });

  it('should skip confirmation when the agreement is checked manually', () => {
    enableCustomLegalUrls();
    const requestConfirmation = vi.fn();
    const continueAction = vi.fn();
    const { result } = renderHook(() => useAuthAgreement(requestConfirmation));

    act(() => {
      result.current.setAgreementChecked(true);
    });

    act(() => {
      result.current.continueWithAgreement(continueAction);
    });

    expect(requestConfirmation).not.toHaveBeenCalled();
    expect(continueAction).toHaveBeenCalledOnce();
  });

  it('should skip confirmation on later visits after consent was given once', () => {
    enableCustomLegalUrls();
    const requestConfirmation = vi.fn((onConfirm: () => void) => onConfirm());
    const continueAction = vi.fn();
    const firstVisit = renderHook(() => useAuthAgreement(requestConfirmation));

    act(() => {
      firstVisit.result.current.continueWithAgreement(continueAction);
    });
    firstVisit.unmount();

    // A fresh hook instance simulates the user returning to the sign-in page.
    const secondVisit = renderHook(() => useAuthAgreement(requestConfirmation));

    expect(secondVisit.result.current.agreementChecked).toBe(true);

    act(() => {
      secondVisit.result.current.continueWithAgreement(continueAction);
    });

    expect(requestConfirmation).toHaveBeenCalledOnce();
    expect(continueAction).toHaveBeenCalledTimes(2);
  });

  it('should forget persisted consent once the agreement is unchecked', () => {
    enableCustomLegalUrls();
    const requestConfirmation = vi.fn();
    const firstVisit = renderHook(() => useAuthAgreement(requestConfirmation));

    act(() => {
      firstVisit.result.current.setAgreementChecked(true);
    });
    act(() => {
      firstVisit.result.current.setAgreementChecked(false);
    });
    firstVisit.unmount();

    const secondVisit = renderHook(() => useAuthAgreement(requestConfirmation));

    expect(secondVisit.result.current.agreementChecked).toBe(false);
  });
});
