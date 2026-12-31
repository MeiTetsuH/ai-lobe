import { cleanup, render, screen } from '@testing-library/react';
import { type ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { mapFeatureFlagsEnvToState } from '@/config/featureFlags';
import { initServerConfigStore, Provider } from '@/store/serverConfig/store';

import StorageSkeleton from './Storage';

const createWrapper = (hideDocs: boolean) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <Provider
      createStore={() =>
        initServerConfigStore({
          featureFlags: {
            ...mapFeatureFlagsEnvToState({}),
            hideDocs,
          },
          serverConfig: { aiProvider: {}, enableBusinessFeatures: false, telemetry: {} },
        })
      }
    >
      {children}
    </Provider>
  );

  return Wrapper;
};

afterEach(() => {
  cleanup();
});

describe('StorageSkeleton', () => {
  it('omits analytics skeleton even when hideDocs is true', () => {
    render(<StorageSkeleton.Body />, { wrapper: createWrapper(true) });

    expect(screen.queryByText('analytics.title')).toBeNull();
    expect(screen.queryByText('analytics.telemetry.title')).toBeNull();
  });
});
