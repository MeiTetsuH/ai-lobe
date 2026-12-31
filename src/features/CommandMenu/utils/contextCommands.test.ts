import { describe, expect, it } from 'vitest';

import { buildContextCommands, CONTEXT_COMMANDS, getContextCommands } from './contextCommands';

describe('CommandMenu contextCommands', () => {
  it('excludes /settings/about from settings commands', () => {
    expect(CONTEXT_COMMANDS.settings.some((cmd) => cmd.path === '/settings/about')).toBe(false);
    expect(CONTEXT_COMMANDS.settings.some((cmd) => cmd.subPath === 'about')).toBe(false);

    const commands = buildContextCommands({ enableBusinessFeatures: false }).settings;
    expect(commands.some((cmd) => cmd.path === '/settings/about')).toBe(false);
    expect(commands.some((cmd) => cmd.path === '/settings/provider')).toBe(true);
  });

  it('filters out the current settings subPath without surfacing /settings/about', () => {
    const commands = getContextCommands('settings', 'profile', {
      enableBusinessFeatures: false,
    });

    expect(commands.some((cmd) => cmd.subPath === 'profile')).toBe(false);
    expect(commands.some((cmd) => cmd.subPath === 'about')).toBe(false);
    expect(commands.some((cmd) => cmd.subPath === 'common')).toBe(true);
  });
});
