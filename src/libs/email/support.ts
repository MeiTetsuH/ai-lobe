import { BRANDING_EMAIL } from '@lobechat/business-const';

interface EmailSupportCopy {
  contactSupport?: string;
  joinDiscord?: string;
}

export const EMAIL_SUPPORT_ADDRESS = BRANDING_EMAIL.support;
export const EMAIL_SUPPORT_REPLY_TO = BRANDING_EMAIL.replyTo;

export const getEmailSupportHtml = (_copy: EmailSupportCopy = {}) => '';

export const getEmailSupportText = (_copy: EmailSupportCopy = {}) => '';
