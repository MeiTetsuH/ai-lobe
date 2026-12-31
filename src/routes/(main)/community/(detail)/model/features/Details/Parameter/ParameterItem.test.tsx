import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ParameterItem from './ParameterItem';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

describe('ParameterItem', () => {
  it('omits the official docs link by default when docUrl is not provided', () => {
    const { container } = render(
      <ParameterItem defaultValue={0.7} desc="Sampling temperature" range={[0, 2]} type="float" />,
    );

    expect(screen.getByText('Sampling temperature')).toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();
  });

  it('renders an explicit docUrl when supplied by a caller', () => {
    render(
      <ParameterItem
        defaultValue={0.7}
        desc="Sampling temperature"
        docUrl="https://example.com/params"
        type="float"
      />,
    );

    const link = screen.getByRole('link', { name: 'models.parameterList.docs' });
    expect(link).toHaveAttribute('href', 'https://example.com/params');
  });
});
