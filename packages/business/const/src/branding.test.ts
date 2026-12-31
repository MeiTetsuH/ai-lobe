import { describe, expect, it } from 'vitest';

import {
  BRANDING_EMAIL,
  BRANDING_INBOX_TITLE,
  BRANDING_LOGO_URL,
  BRANDING_NAME,
  BRANDING_URL,
  ORG_NAME,
} from './branding';

describe('branding constants', () => {
  it('sets the personal Lobe.mz brand and Chat MZ default assistant', () => {
    expect(BRANDING_NAME).toBe('Lobe.mz');
    expect(ORG_NAME).toBe('Lobe.mz');
    expect(BRANDING_INBOX_TITLE).toBe('Chat MZ');
    expect(BRANDING_LOGO_URL).toBe('');
    expect(BRANDING_URL.subscription).toBeUndefined();
  });
});

describe('BRANDING_EMAIL', () => {
  it('leaves Reply-To unset by default for self-hosted deployments', () => {
    expect(BRANDING_EMAIL.replyTo).toBeUndefined();
  });
});
