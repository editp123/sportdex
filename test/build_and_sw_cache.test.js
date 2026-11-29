import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = path.resolve(__dirname, '..');

describe('SW LRU Tile Cache & Single-Bundle App Shell', () => {
  it('loads unminified app.js and style.css cleanly in index.html & sw.js', () => {
    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    const swSrc = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
    expect(html).toContain('href="style.css?v=');
    expect(html).toContain('src="app.js?v=');
    expect(swSrc).not.toContain('dist/');
    expect(fs.existsSync(path.join(rootDir, 'dist'))).toBe(false);
  });

  it('uses LRU eviction and protects map style/sprite assets in sw.js', async () => {
    const swSrc = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
    expect(swSrc).toContain('recordTileAccess');
    expect(swSrc).toContain('isProtectedTileAsset');
    expect(swSrc).toContain('TILE_META_CACHE');

    const deleted = [];
    const storedKeys = [
      { url: 'https://tiles.bergfex.at/styles/bergfex-osm/style.json' },
      { url: 'https://tiles.bergfex.at/14/8710/5744.pbf' },
      { url: 'https://tiles.bergfex.at/14/8711/5744.pbf' },
      { url: 'https://tiles.bergfex.at/14/8712/5744.pbf' }
    ];
    for (let i = 0; i < 1200; i++) {
      storedKeys.push({ url: `https://tiles.bergfex.at/12/100/${i}.pbf` });
    }

    let nowTs = 100;
    const metaMap = new Map();
    const sandbox = {
      self: {
        location: { origin: 'https://sportdex.app' },
        addEventListener: () => {},
        skipWaiting: () => Promise.resolve(),
        clients: { claim: () => Promise.resolve() }
      },
      Response: class { constructor(b) { this.body = b; } },
      URL,
      Map,
      Date: { now: () => nowTs },
      Promise,
      setTimeout,
      clearTimeout,
      caches: {
        open: async (name) => {
          if (name === 'sportdex-tile-meta-v1') {
            return { match: async () => null, put: async (k, v) => metaMap.set(k, v) };
          }
          return {
            keys: async () => storedKeys,
            delete: async (req) => { deleted.push(req.url); return true; }
          };
        },
        keys: async () => [],
        delete: async () => true,
        match: async () => null
      }
    };
    vm.runInNewContext(swSrc, sandbox);

    nowTs = 100; sandbox.recordTileAccess('https://tiles.bergfex.at/14/8710/5744.pbf');
    nowTs = 200; sandbox.recordTileAccess('https://tiles.bergfex.at/14/8712/5744.pbf');
    for (let i = 0; i < 1200; i++) {
      nowTs = 500 + i;
      sandbox.recordTileAccess(`https://tiles.bergfex.at/12/100/${i}.pbf`);
    }
    nowTs = 999999; sandbox.recordTileAccess('https://tiles.bergfex.at/14/8711/5744.pbf');

    await sandbox.trimTileCacheIfNeeded(true);

    expect(deleted.length).toBe(4);
    expect(deleted).toContain('https://tiles.bergfex.at/14/8710/5744.pbf');
    expect(deleted).toContain('https://tiles.bergfex.at/14/8712/5744.pbf');
    expect(deleted).not.toContain('https://tiles.bergfex.at/14/8711/5744.pbf');
    expect(deleted).not.toContain('https://tiles.bergfex.at/styles/bergfex-osm/style.json');
  });

  it('defers all external & local scripts, caches DB reads, pools mini-maps (<=10), and eliminates CSS compositor bottlenecks', () => {
    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    const css = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf8');
    const appCode = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');

    // Every <script src="..."> should use defer so initial render is non-blocking
    const scriptTags = html.match(/<script\s+[^>]*src="[^"]+"[^>]*>/g) || [];
    expect(scriptTags.length).toBeGreaterThanOrEqual(10);
    scriptTags.forEach(tag => expect(tag).toMatch(/\bdefer\b/));

    // CSS compositor & virtualization rules
    expect(css).not.toMatch(/transition:\s*all\b/);
    expect(css).toContain('content-visibility: auto;');
    expect(css).toContain('overflow-clip-margin: 14px;');
    expect(css).toContain('overscroll-behavior: contain;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.mini-map-svg-preview');

    // App structure guards
    expect(appCode).toContain('const _dbStoreCache = new Map();');
    expect(appCode).toContain('const MAX_MINI_MAP_INSTANCES = 10;');
    expect(appCode).toContain('preferCanvas: true');
    expect(appCode).toContain('function buildMiniMapSvgPlaceholder(');
    expect(appCode).toContain('function evictMiniMap(');
    expect(appCode).toContain('const CARD_SVG_ICONS = {');
    expect(appCode).toContain('function isStatisticsViewActive()');
    expect(appCode).toContain('function scheduleIdleTask(');
    expect(appCode).toContain('{ passive: true }');
  });
});
