import { BRANDING_NAME } from '@lobechat/business-const';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { BuiltinAgentSkillDetailProvider } from './BuiltinAgentSkillDetailProvider';
import { BuiltinDetailProvider } from './BuiltinDetailProvider';
import { useDetailContext } from './DetailContext';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (_key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? '',
  }),
}));

vi.mock('swr', () => ({
  default: () => ({ data: 'skill content' }),
}));

vi.mock('@/store/tool', () => ({
  useToolStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      builtinSkills: [
        {
          avatar: '🔧',
          description: 'Builtin agent skill',
          identifier: 'test-skill',
          name: 'Test Skill',
        },
      ],
      builtinTools: [
        {
          identifier: 'test-tool',
          manifest: {
            api: [],
            meta: {
              avatar: '🛠️',
              description: 'Builtin tool',
              readme: 'Readme',
              title: 'Test Tool',
            },
          },
        },
      ],
    }),
}));

vi.mock('@/store/tool/selectors', () => ({
  builtinToolSelectors: {
    allMetaList: () => [
      {
        identifier: 'test-tool',
        meta: {
          avatar: '🛠️',
          description: 'Builtin tool',
          title: 'Test Tool',
        },
      },
    ],
  },
}));

const ContextProbe = () => {
  const { author, authorUrl } = useDetailContext();
  return (
    <div>
      <span data-testid="author">{author}</span>
      <span data-testid="author-url">{authorUrl ?? 'none'}</span>
    </div>
  );
};

describe('Builtin skill detail providers', () => {
  it('uses BRANDING_NAME and omits authorUrl in BuiltinDetailProvider', () => {
    render(
      <BuiltinDetailProvider identifier="test-tool">
        <ContextProbe />
      </BuiltinDetailProvider>,
    );

    expect(screen.getByTestId('author').textContent).toBe(BRANDING_NAME);
    expect(screen.getByTestId('author-url').textContent).toBe('none');
  });

  it('uses BRANDING_NAME and omits authorUrl in BuiltinAgentSkillDetailProvider', () => {
    render(
      <BuiltinAgentSkillDetailProvider identifier="test-skill">
        <ContextProbe />
      </BuiltinAgentSkillDetailProvider>,
    );

    expect(screen.getByTestId('author').textContent).toBe(BRANDING_NAME);
    expect(screen.getByTestId('author-url').textContent).toBe('none');
  });
});
