import { AgentRuntimeErrorType } from '@lobechat/types';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  convertIterableToStream,
  createFirstErrorHandleTransformer,
  readableFromAsyncIterable,
} from './protocol';

afterEach(() => vi.restoreAllMocks());

const drain = async (readable: ReadableStream<any>) => {
  const reader = readable.getReader();
  const chunks: any[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  return chunks;
};

describe('createFirstErrorHandleTransformer upstream disconnects', () => {
  it('should classify an upstream socket drop as ProviderStreamInterrupted', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // undici's shape when the provider resets the connection mid-body
    // (op_1794405705354).
    async function* erroringStream() {
      yield 'first';
      throw new TypeError('terminated', { cause: new Error('read ECONNRESET') });
    }

    const chunks = await drain(
      convertIterableToStream(erroringStream()).pipeThrough(
        createFirstErrorHandleTransformer(undefined, 'lobehub'),
      ),
    );

    expect(chunks[1].causeMessage).toBe('read ECONNRESET');
    expect(chunks[1].errorType).toBe(AgentRuntimeErrorType.ProviderStreamInterrupted);
  });

  it('should keep ProviderBizError for other iterator failures', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    async function* erroringStream() {
      yield 'first';
      throw new Error('rate limit');
    }

    const chunks = await drain(
      convertIterableToStream(erroringStream()).pipeThrough(createFirstErrorHandleTransformer()),
    );

    expect(chunks[1].errorType).toBe(AgentRuntimeErrorType.ProviderBizError);
  });

  it('should let the provider error handler win over disconnect detection', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    async function* erroringStream() {
      yield 'first';
      throw new TypeError('terminated');
    }

    const chunks = await drain(
      convertIterableToStream(erroringStream()).pipeThrough(
        createFirstErrorHandleTransformer(() => AgentRuntimeErrorType.InvalidProviderAPIKey),
      ),
    );

    expect(chunks[1].errorType).toBe(AgentRuntimeErrorType.InvalidProviderAPIKey);
  });

  it('should log non-abort mid-stream iterator errors with provider, model, and cause', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    async function* erroringStream() {
      yield 'first';
      throw new TypeError('terminated', { cause: new Error('read ECONNRESET') });
    }

    await drain(
      readableFromAsyncIterable(erroringStream(), {
        model: 'google/gemini-helium',
        provider: 'openai',
      }),
    );

    await drain(
      convertIterableToStream(erroringStream(), {
        model: 'google/gemini-helium',
        provider: 'openai',
      }),
    );

    expect(errorSpy).toHaveBeenCalledTimes(2);
    expect(errorSpy).toHaveBeenNthCalledWith(1, '[model-runtime:stream-error]', {
      causeMessage: 'read ECONNRESET',
      causeName: 'Error',
      disconnect: true,
      message: 'terminated',
      model: 'google/gemini-helium',
      name: 'TypeError',
      provider: 'openai',
    });
    expect(errorSpy).toHaveBeenNthCalledWith(2, '[model-runtime:stream-error]', {
      causeMessage: 'read ECONNRESET',
      causeName: 'Error',
      disconnect: true,
      message: 'terminated',
      model: 'google/gemini-helium',
      name: 'TypeError',
      provider: 'openai',
    });
  });

  it('should not log AbortError as a mid-stream error', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    async function* abortedStream() {
      yield 'first';
      throw Object.assign(new Error('Request was aborted'), { name: 'AbortError' });
    }

    await drain(readableFromAsyncIterable(abortedStream(), { provider: 'openai' }));
    await drain(convertIterableToStream(abortedStream(), { provider: 'openai' }));

    expect(errorSpy).not.toHaveBeenCalled();
  });
});
