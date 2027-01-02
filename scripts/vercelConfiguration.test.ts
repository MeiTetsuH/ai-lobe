import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { pathToRegexp } = require('next/dist/compiled/path-to-regexp') as {
  pathToRegexp: (pattern: string) => RegExp;
};

const repoRoot = path.resolve(import.meta.dirname, '..');

describe('private Vercel deployment configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('covers tsconfig path-aliased and canvas-runtime workspace packages in vercel.json installCommand', () => {
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'),
    ) as { installCommand: string };
    const tsconfig = JSON.parse(fs.readFileSync(path.join(repoRoot, 'tsconfig.json'), 'utf8')) as {
      compilerOptions?: { paths?: Record<string, string[]> };
    };
    const canvasPluginSource = fs.readFileSync(
      path.join(repoRoot, 'plugins/vite/canvasRuntime.ts'),
      'utf8',
    );

    const manifests = new Map<string, { dependencies: string[]; dir: string; name: string }>();
    const registerManifest = (manifestPath: string) => {
      if (!fs.existsSync(manifestPath)) return;
      const pkg = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        name?: string;
      };
      if (!pkg.name) return;
      manifests.set(pkg.name, {
        dependencies: [
          ...Object.keys(pkg.dependencies ?? {}),
          ...Object.keys(pkg.devDependencies ?? {}),
        ],
        dir: path.relative(repoRoot, path.dirname(manifestPath)).replaceAll('\\', '/'),
        name: pkg.name,
      });
    };

    registerManifest(path.join(repoRoot, 'package.json'));
    for (const group of ['packages', 'apps']) {
      for (const entry of fs.readdirSync(path.join(repoRoot, group), { withFileTypes: true })) {
        if (entry.isDirectory()) {
          registerManifest(path.join(repoRoot, group, entry.name, 'package.json'));
        }
      }
    }

    expect(vercelConfig.installCommand.length).toBeLessThanOrEqual(256);

    const patterns = [
      ...vercelConfig.installCommand.matchAll(/(?:--filter|-F)\s+['"]?([^\s'"]+?)['"]?\.\.\./g),
    ].map((match) => match[1].replace(/^\.\.\./, ''));
    const roots = [...manifests.keys()].filter((pkgName) =>
      patterns.some((pattern) => path.matchesGlob(pkgName, pattern)),
    );
    const closure = new Set<string>();
    const queue = [...roots];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (closure.has(current)) continue;
      const manifest = manifests.get(current);
      if (!manifest) continue;
      closure.add(current);
      for (const dep of manifest.dependencies) {
        if (manifests.has(dep) && !closure.has(dep)) queue.push(dep);
      }
    }

    const requiredDirs = new Set<string>();
    for (const targets of Object.values(tsconfig.compilerOptions?.paths ?? {})) {
      for (const target of targets) {
        const match = /^\.\/(packages\/[^/]+)\//.exec(target);
        if (match) requiredDirs.add(match[1]);
      }
    }
    for (const match of canvasPluginSource.matchAll(/packages\/([^/'"]+)/g)) {
      requiredDirs.add(`packages/${match[1]}`);
    }

    const byDir = new Map([...manifests.values()].map((item) => [item.dir, item.name]));
    const missingPackages = [...requiredDirs]
      .map((dir) => byDir.get(dir))
      .filter((name): name is string => Boolean(name) && !closure.has(name));

    expect(missingPackages).toEqual([]);
  });

  it('serves 1-year immutable cache headers for content-hashed SPA assets while preserving the 1-day /_spa fallback', () => {
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'vercel.json'), 'utf8'),
    ) as {
      headers: Array<{ headers: Array<{ key: string; value: string }>; source: string }>;
    };

    const compiledRules = vercelConfig.headers.map((rule) => ({
      headers: rule.headers,
      regex: pathToRegexp(rule.source),
    }));

    const resolveEffectiveHeaders = (pathname: string) => {
      const resolved = new Map<string, string>();
      for (const rule of compiledRules) {
        if (rule.regex.test(pathname)) {
          for (const header of rule.headers) {
            resolved.set(header.key.toLowerCase(), header.value);
          }
        }
      }
      return resolved;
    };

    const immutableValue = 'public, max-age=31536000, s-maxage=31536000, immutable';
    const fallbackValue =
      'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800, stale-if-error=86400, immutable';

    for (const surface of ['_spa', '_spa-auth', '_spa-share', '_spa-workbench']) {
      for (const subdir of ['assets', 'vendor', 'i18n', 'shiki', 'model-bank', 'devtools']) {
        const samplePath =
          subdir === 'i18n'
            ? `/${surface}/i18n/zh-CN/chat-abc123.json`
            : `/${surface}/${subdir}/chunk-abc123.js`;
        const headers = resolveEffectiveHeaders(samplePath);
        expect(headers.get('cache-control'), samplePath).toBe(immutableValue);
        expect(headers.get('cdn-cache-control'), samplePath).toBe(immutableValue);
        expect(headers.get('x-robots-tag'), samplePath).toBe('noindex, nofollow');
      }
    }

    for (const unhashedRootPath of ['/_spa/favicon.ico', '/_spa/apple-touch-icon.png']) {
      const headers = resolveEffectiveHeaders(unhashedRootPath);
      expect(headers.get('cache-control'), unhashedRootPath).toBe(fallbackValue);
      expect(headers.get('cdn-cache-control'), unhashedRootPath).toBe(fallbackValue);
    }
  });

  it.each([
    ['production', '1'],
    ['preview', '1'],
    [undefined, '0'],
  ])('inlines only the build target for %s', async (target, expected) => {
    vi.stubEnv('VERCEL_ENV', target);
    vi.stubEnv('DATABASE_URL', 'private-test-value');
    const { default: config } = await import('../next.config');

    expect(config.env).toEqual({ LOBE_VERCEL_BUILD: expected });
  });

  it('keeps application responses out of search indexes', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const { default: config } = await import('../next.config');
    const rules = await config.headers!();
    const globalRules = rules.filter((rule) => rule.source === '/:path*');

    expect(globalRules.at(-1)?.headers).toContainEqual({
      key: 'x-robots-tag',
      value: 'noindex, nofollow',
    });
  });

  it('keeps CDN assets out of functions without excluding runtime source', async () => {
    vi.stubEnv('VERCEL_ENV', 'production');
    const { default: config } = await import('../next.config');
    const patterns = config.outputFileTracingExcludes?.['*'] ?? [];
    const excluded = (file: string) => patterns.some((pattern) => path.matchesGlob(file, pattern));

    for (const surface of ['_spa', '_spa-auth', '_spa-share', '_spa-workbench']) {
      expect(excluded(`public/${surface}/assets/entry.js`)).toBe(true);
    }
    for (const surface of ['desktop', 'mobile', 'auth', 'share', 'workbench']) {
      expect(excluded(`dist/${surface}/assets/entry.js`)).toBe(true);
    }
    expect(
      excluded('node_modules/.pnpm/ffmpeg-static@5.3.0/node_modules/ffmpeg-static/ffmpeg'),
    ).toBe(true);
    expect(excluded('apps/server/src/services/file/index.ts')).toBe(false);
    expect(excluded('src/app/spa-share/shareHtmlTemplate.ts')).toBe(false);
  });
});
