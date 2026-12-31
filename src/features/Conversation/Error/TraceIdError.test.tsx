import type * as LobeUI from '@lobehub/ui';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import TraceIdError from './TraceIdError';

const mocks = vi.hoisted(() => ({
  copyToClipboard: vi.fn().mockResolvedValue(undefined),
  retryParentMessage: vi.fn(),
  toastSuccess: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@lobehub/ui', async (importOriginal) => {
  const actual = await importOriginal<typeof LobeUI>();

  return {
    ...actual,
    copyToClipboard: mocks.copyToClipboard,
    toast: {
      ...actual.toast,
      success: mocks.toastSuccess,
    },
  };
});

vi.mock('@/business/client/features/ChatErrorSupportAction', () => ({
  ChatErrorSupportAction: () => null,
}));

vi.mock('@/features/Conversation/store', () => ({
  useConversationStore: (selector: (state: { context: Record<string, undefined> }) => unknown) =>
    selector({ context: {} }),
}));

vi.mock('./useFailedMessage', () => ({
  useFailedMessage: () => undefined,
}));

vi.mock('./useRetryParentMessage', () => ({
  useRetryParentMessage: () => ({
    disabled: false,
    loading: false,
    retryParentMessage: mocks.retryParentMessage,
  }),
}));

describe('TraceIdError', () => {
  it('omits the official Discord link while keeping description, traceId copy, and retry', () => {
    const onRetry = vi.fn();

    render(<TraceIdError id="msg-1" traceId="trace-xyz" onRetry={onRetry} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText(/Discord/i)).not.toBeInTheDocument();
    expect(screen.getByText(/unknownError\.desc/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('trace-xyz'));
    expect(mocks.copyToClipboard).toHaveBeenCalledWith('trace-xyz');

    fireEvent.click(screen.getByRole('button', { name: 'unknownError.retry' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
