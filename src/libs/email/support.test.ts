import { BRANDING_EMAIL } from '@lobechat/business-const';
import { describe, expect, it } from 'vitest';

import {
  EMAIL_SUPPORT_ADDRESS,
  EMAIL_SUPPORT_REPLY_TO,
  getEmailSupportHtml,
  getEmailSupportText,
} from './support';

describe('email support helpers', () => {
  it('omits official support email and Discord links from HTML and plain-text helpers', () => {
    const html = getEmailSupportHtml();
    const text = getEmailSupportText();

    expect(EMAIL_SUPPORT_ADDRESS).toBe(BRANDING_EMAIL.support);
    expect(EMAIL_SUPPORT_REPLY_TO).toBe(BRANDING_EMAIL.replyTo);
    expect(html).toBe('');
    expect(text).toBe('');
    expect(html).not.toContain('support@lobehub.com');
    expect(html).not.toContain('discord.gg');
    expect(text).not.toContain('support@lobehub.com');
    expect(text).not.toContain('discord.gg');
  });

  it('continues to return empty strings when custom copy is passed', () => {
    expect(
      getEmailSupportHtml({
        contactSupport: '<script>alert("support")</script>',
        joinDiscord: '<strong>Discord</strong>',
      }),
    ).toBe('');
    expect(
      getEmailSupportText({
        contactSupport: 'Help',
        joinDiscord: 'Community',
      }),
    ).toBe('');
  });
});
