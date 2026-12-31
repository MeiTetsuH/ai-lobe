import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import AboutSkeleton from './About';

afterEach(() => {
  cleanup();
});

describe('AboutSkeleton', () => {
  it('renders the About group skeleton without social, contact, legal, or analytics blocks', () => {
    render(<AboutSkeleton.Body />);

    expect(screen.queryByText('contact')).toBeNull();
    expect(screen.queryByText('legal')).toBeNull();
    expect(screen.queryByText('analytics.title')).toBeNull();
    expect(screen.queryByText('analytics.telemetry.title')).toBeNull();
  });
});
