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
});
