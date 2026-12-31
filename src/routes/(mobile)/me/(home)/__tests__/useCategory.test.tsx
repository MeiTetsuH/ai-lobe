import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type * as ConstVersionModule from '@/const/version';
import { ServerConfigStoreProvider } from '@/store/serverConfig/Provider';
import { useUserStore } from '@/store/user';

import { useCategory } from '../features/useCategory';

const wrapper: React.JSXElementConstructor<{ children: React.ReactNode }> = ({ children }) => (
  <ServerConfigStoreProvider>{children}</ServerConfigStoreProvider>
);

// Mock dependencies
const mockNavigate = vi.fn();
vi.mock('react-router', () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock('react-i18next', () => ({
  useTranslation: vi.fn(() => ({
    t: vi.fn((key) => key),
  })),
}));

// Mock version constants
vi.mock('@/const/version', async (importOriginal) => {
  const actual = await importOriginal<typeof ConstVersionModule>();
  return {
    ...actual,
    isServerMode: false,
  };
});

afterEach(() => {
  mockNavigate.mockReset();
});

describe('useCategory', () => {
  it('should return only profile and setting without trailing dividers when logged in', () => {
    act(() => {
      useUserStore.setState({ isSignedIn: true });
    });

    const { result } = renderHook(() => useCategory(), { wrapper });

    const items = result.current;
    expect(items.some((item) => item.key === 'profile')).toBe(true);
    expect(items.some((item) => item.key === 'setting')).toBe(true);
    expect(items.some((item) => item.key === 'get-desktop-app')).toBe(false);
    expect(items.some((item) => item.key === 'cloud')).toBe(false);
    expect(items.some((item) => item.key === 'docs')).toBe(false);
    expect(items.some((item) => item.key === 'feedback')).toBe(false);
    expect(items.some((item) => item.key === 'changelog')).toBe(false);
    expect(items.at(-1)?.type).not.toBe('divider');
    expect(items.map((item) => item.key ?? item.type)).toEqual(['divider', 'profile', 'setting']);
  });

  it('should return an empty list without dangling dividers when not logged in', () => {
    act(() => {
      useUserStore.setState({ isSignedIn: false });
    });

    const { result } = renderHook(() => useCategory(), { wrapper });

    expect(result.current).toEqual([]);
  });
});
