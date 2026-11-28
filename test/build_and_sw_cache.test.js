import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = path.resolve(__dirname, '..');

describe('Build Code-Splitting, Minification & SW LRU Tile Cache', () => {
  it('generates smaller core JS/CSS bundles and lazy feature chunks in dist/', () => {
    const appSrcSize = fs.statSync(path.join(rootDir, 'app.js')).size;
    const cssSrcSize = fs.statSync(path.join(rootDir, 'style.css')).size;

    const coreJsPath = path.join(rootDir, 'dist/app.core.min.js');
    const yrChunkPath = path.join(rootDir, 'dist/chunks/year-review.min.js');
    const trimChunkPath = path.join(rootDir, 'dist/chunks/track-trimmer.min.js');
    const gpxChunkPath = path.join(rootDir, 'dist/chunks/gpx-editor.min.js');
    const gradesMinPath = path.join(rootDir, 'dist/grades.min.js');
    const coreCssPath = path.join(rootDir, 'dist/style.core.min.css');
    const defCssPath = path.join(rootDir, 'dist/style.deferred.min.css');

    [coreJsPath, yrChunkPath, trimChunkPath, gpxChunkPath, gradesMinPath, coreCssPath, defCssPath].forEach((p) => {
      expect(fs.existsSync(p)).toBe(true);
      expect(fs.statSync(p).size).toBeGreaterThan(0);
    });

    // Core bundles must be substantially smaller than raw monolithic sources
    expect(fs.statSync(coreJsPath).size).toBeLessThan(appSrcSize * 0.75);
    expect(fs.statSync(coreCssPath).size).toBeLessThan(cssSrcSize * 0.7);

    const coreJs = fs.readFileSync(coreJsPath, 'utf8');
    expect(coreJs).toContain('__sportdexLoadChunk');
    expect(coreJs).toContain('dist/chunks/gpx-editor.min.js');
    expect(coreJs).toContain('dist/chunks/year-review.min.js');
    expect(coreJs).toContain('dist/chunks/track-trimmer.min.js');
  });

  it('uses LRU eviction and protects map style/sprite assets in sw.js', async () => {
    const swSrc = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
    expect(swSrc).toContain('recordTileAccess');
    expect(swSrc).toContain('isProtectedTileAsset');
    expect(swSrc).toContain('TILE_META_CACHE');

    // Simulate LRU eviction keeping recently used tiles and protected assets
    const deleted = [];
    const storedKeys = [
      { url: 'https://tiles.bergfex.at/styles/bergfex-osm/style.json' },
      { url: 'https://tiles.bergfex.at/14/8710/5744.pbf' }, // old
      { url: 'https://tiles.bergfex.at/14/8711/5744.pbf' }, // recently used
      { url: 'https://tiles.bergfex.at/14/8712/5744.pbf' }  // medium
    ];
    // Add 1200 dummy old tiles to exceed MAX_TILE_CACHE_ENTRIES (1200)
    for (let i = 0; i < 1200; i++) {
      storedKeys.push({ url: `https://tiles.bergfex.at/12/100/${i}.pbf` });
    }

    let nowTs = 100;
    const MockDate = { now: () => nowTs };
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
      Date: MockDate,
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

    // Record accesses via recordTileAccess with advancing timestamps (8710 stale, 8711 fresh)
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
});
