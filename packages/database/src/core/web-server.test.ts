// @vitest-environment node
import type * as VercelFunctions from '@vercel/functions';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type * as PoolMetricsModule from './poolMetrics';
import type * as WebServerModule from './web-server';

const attachOrder = vi.hoisted(() => ({ errorListenersAtAttach: 0 }));

vi.mock('@vercel/functions', async (importOriginal) => {
  const actual = await importOriginal<typeof VercelFunctions>();
  return {
    ...actual,
    attachDatabasePool: vi.fn((pool: Parameters<typeof actual.attachDatabasePool>[0]) => {
      attachOrder.errorListenersAtAttach =
        (pool as { listenerCount?: (event: string) => number }).listenerCount?.('error') ?? 0;
      return actual.attachDatabasePool(pool);
    }),
  };
});

let attachDatabasePool: typeof VercelFunctions.attachDatabasePool;
let buildPoolOptions: typeof WebServerModule.buildPoolOptions;
let enablePoolMetrics: typeof PoolMetricsModule.enablePoolMetrics;
let getDBInstance: typeof WebServerModule.getDBInstance;
let getRegisteredPools: typeof PoolMetricsModule.getRegisteredPools;
let MAIN_DB_POOL_NAME: typeof PoolMetricsModule.MAIN_DB_POOL_NAME;

beforeAll(async () => {
  // `vitest.config.server.mts` runs with `isolate: false`: an earlier test file
  // on the same worker importing `db-adaptor` pre-caches `web-server.ts` bound
  // to the unmocked `attachDatabasePool`. Resetting the module cache here
  // guarantees `web-server.ts` evaluates against this suite's mock.
  vi.resetModules();
  ({ attachDatabasePool } = await import('@vercel/functions'));
  ({ enablePoolMetrics, getRegisteredPools, MAIN_DB_POOL_NAME } = await import('./poolMetrics'));
  ({ buildPoolOptions, getDBInstance } = await import('./web-server'));
});

afterAll(() => {
  vi.doUnmock('@vercel/functions');
  vi.resetModules();
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  attachOrder.errorListenersAtAttach = 0;
  delete (globalThis as Record<symbol, unknown>)[Symbol.for('lobehub.dbPoolMetrics')];
});

describe('buildPoolOptions', () => {
  it('bounds the wait for a pool connection by default', () => {
    expect(buildPoolOptions({})).toEqual({ connectionTimeoutMillis: 30_000 });
  });

  it('lets DATABASE_POOL_ACQUIRE_TIMEOUT override the wait, including 0 for no limit', () => {
    expect(buildPoolOptions({ DATABASE_POOL_ACQUIRE_TIMEOUT: 5000 })).toEqual({
      connectionTimeoutMillis: 5000,
    });
    expect(buildPoolOptions({ DATABASE_POOL_ACQUIRE_TIMEOUT: 0 })).toEqual({
      connectionTimeoutMillis: 0,
    });
  });

  it('sets the pool size only when DATABASE_POOL_MAX is configured', () => {
    expect(buildPoolOptions({ DATABASE_POOL_MAX: 50 })).toEqual({
      connectionTimeoutMillis: 30_000,
      max: 50,
    });
    expect(buildPoolOptions({})).not.toHaveProperty('max');
  });

  it('keeps the server-side statement and idle-in-transaction timeouts', () => {
    expect(buildPoolOptions({ DATABASE_STATEMENT_TIMEOUT: 60_000 })).toEqual({
      connectionTimeoutMillis: 30_000,
      idle_in_transaction_session_timeout: 60_000,
      statement_timeout: 60_000,
    });
  });
});

describe('getDBInstance pool metrics', () => {
  const create = (driver: 'neon' | 'node') => {
    vi.stubEnv('NODE_ENV', 'production');
    return getDBInstance({
      DATABASE_DRIVER: driver,
      DATABASE_POOL_MAX: 3,
      DATABASE_URL: 'postgres://user:pass@127.0.0.1:1/db',
      KEY_VAULTS_SECRET: 'test-secret',
    }) as unknown as {
      $client: {
        end: () => Promise<void>;
        listenerCount: (event: string) => number;
        options?: {
          keepAlive?: boolean;
          keepAliveInitialDelayMillis?: number;
          max?: number;
        };
      };
    };
  };

  it.each(['node', 'neon'] as const)(
    'registers the %s main pool once metrics are on',
    async (driver) => {
      enablePoolMetrics();
      const db = create(driver);

      const [entry] = getRegisteredPools();
      expect(getRegisteredPools()).toHaveLength(1);
      expect(entry.name).toBe(MAIN_DB_POOL_NAME);
      expect(entry.pool).toBe(db.$client);
      expect(entry.pool.options?.max).toBe(3);
      await db.$client.end();
    },
  );

  it('leaves the pool alone while metrics are off', async () => {
    const db = create('node');
    expect(getRegisteredPools()).toEqual([]);
    await db.$client.end();
  });

  it('attaches NodePool to Vercel Fluid Compute lifecycle with TCP keepAlive after registering error observer', async () => {
    const db = create('node');

    expect(attachDatabasePool).toHaveBeenCalledTimes(1);
    expect(attachDatabasePool).toHaveBeenCalledWith(db.$client);
    expect(attachOrder.errorListenersAtAttach).toBeGreaterThanOrEqual(1);
    expect(db.$client.listenerCount('release')).toBeGreaterThanOrEqual(1);
    expect(db.$client.options).toMatchObject({
      keepAlive: true,
      keepAliveInitialDelayMillis: 10_000,
    });
    await db.$client.end();
  });

  it('does not call attachDatabasePool for the WebSocket NeonPool driver', async () => {
    const db = create('neon');

    expect(attachDatabasePool).not.toHaveBeenCalled();
    await db.$client.end();
  });
});
