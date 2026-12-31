import { describe, expect, it } from 'vitest';

import {
  createAgentDeviceAgencyConfig,
  resolveCreateAgentDeviceOptions,
  resolveCreatedAgentPath,
  stepCreateAgentDevice,
} from './createDevice';

describe('resolveCreateAgentDeviceOptions', () => {
  it('leads with auto, omits the unused cloud sandbox, and never offers this computer on the web', () => {
    expect(resolveCreateAgentDeviceOptions(false)).toEqual(['auto']);
    expect(resolveCreateAgentDeviceOptions(false, 'hidden')).toEqual(['auto']);
  });

  it('offers this computer on the desktop app without the cloud sandbox', () => {
    expect(resolveCreateAgentDeviceOptions(true)).toEqual(['auto', 'local']);
  });

  it('lists a locked cloud host last and an available one first', () => {
    expect(resolveCreateAgentDeviceOptions(false, 'locked')).toEqual(['auto', 'cloudHost']);
    expect(resolveCreateAgentDeviceOptions(true, 'available')).toEqual([
      'cloudHost',
      'auto',
      'local',
    ]);
  });
});

describe('stepCreateAgentDevice', () => {
  const desktop = resolveCreateAgentDeviceOptions(true, 'locked');

  it('moves down and up among the choosable rows', () => {
    expect(stepCreateAgentDevice('auto', 'ArrowDown', desktop, 'cloudHost')).toBe('local');
    expect(stepCreateAgentDevice('local', 'ArrowUp', desktop, 'cloudHost')).toBe('auto');
    expect(stepCreateAgentDevice('auto', 'ArrowRight', desktop, 'cloudHost')).toBe('local');
    expect(stepCreateAgentDevice('local', 'ArrowLeft', desktop, 'cloudHost')).toBe('auto');
  });

  it('skips the locked cloud host and wraps around', () => {
    expect(stepCreateAgentDevice('local', 'ArrowDown', desktop, 'cloudHost')).toBe('auto');
    expect(stepCreateAgentDevice('auto', 'ArrowUp', desktop, 'cloudHost')).toBe('local');
    expect(
      stepCreateAgentDevice(
        'auto',
        'ArrowDown',
        resolveCreateAgentDeviceOptions(false, 'locked'),
        'cloudHost',
      ),
    ).toBe('auto');
  });

  it('moves onto an available cloud host like any other row', () => {
    const open = resolveCreateAgentDeviceOptions(false, 'available');
    expect(stepCreateAgentDevice('auto', 'ArrowUp', open)).toBe('cloudHost');
    expect(stepCreateAgentDevice('cloudHost', 'ArrowDown', open)).toBe('auto');
  });

  it('ignores other keys', () => {
    expect(stepCreateAgentDevice('auto', 'Enter', desktop)).toBeUndefined();
  });
});

describe('createAgentDeviceAgencyConfig', () => {
  it('stores the target as picked, never `none`', () => {
    expect(createAgentDeviceAgencyConfig('sandbox')).toEqual({ executionTarget: 'sandbox' });
    expect(createAgentDeviceAgencyConfig('auto')).toEqual({ executionTarget: 'auto' });
  });

  it('pins local to this machine when its device id is known', () => {
    expect(createAgentDeviceAgencyConfig('local', 'dev-1')).toEqual({
      boundDeviceId: 'dev-1',
      executionTarget: 'local',
    });
    expect(createAgentDeviceAgencyConfig('local')).toEqual({ executionTarget: 'local' });
  });

  it('binds a provisioned cloud host as a device, and runs on auto without one', () => {
    expect(createAgentDeviceAgencyConfig('cloudHost', 'dev-cloud')).toEqual({
      boundDeviceId: 'dev-cloud',
      executionTarget: 'device',
    });
    expect(createAgentDeviceAgencyConfig('cloudHost')).toEqual({ executionTarget: 'auto' });
  });
});

describe('resolveCreatedAgentPath', () => {
  it('opens a new agent on its chat', () => {
    expect(resolveCreatedAgentPath('a1')).toBe('/agent/a1');
  });
});
