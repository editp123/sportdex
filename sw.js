const CACHE_NAME = 'sportdex-v124';
const TILE_CACHE_NAME = 'sportdex-tiles-v2';
const TILE_META_CACHE = 'sportdex-tile-meta-v1';
const TILE_META_KEY = '/__sportdex_tile_lru_v1.json';
const MAX_TILE_CACHE_ENTRIES = 1200;

let tileCacheHandlePromise = null;
function getTileCacheHandle() {
  if (!tileCacheHandlePromise) {
    tileCacheHandlePromise = caches.open(TILE_CACHE_NAME).catch((err) => {
      tileCacheHandlePromise = null;
      throw err;
    });
  }
  return tileCacheHandlePromise;
}

let tileCacheWriteCounter = 0;
let tileLruDirty = false;
let tileLruLoaded = false;
let tileLruLoadPromise = null;
let tileLruFlushTimer = null;
const tileLruMap = new Map();

const MAP_TILE_HOSTS = [
  'tiles.bergfex.at',
  'tiles-preview.bergfex.at',
  'tile.opentopomap.org',
  'server.arcgisonline.com',
  'services.arcgisonline.com',
  'tiles.mapterhorn.com',
  'tile.waymarkedtrails.org'
];

function isMapTileHostname(hostname) {
  return MAP_TILE_HOSTS.some((h) => hostname === h || hostname.endsWith('.' + h));
}

function isProtectedTileAsset(urlStr) {
  return /(?:style\.json|contours\.json|vector-tiles\.json|sprite[^/]*\.(?:json|png)|\/fonts\/)/i.test(urlStr);
}

function isRevalidatableTileJson(urlStr) {
  return /(?:style\.json|contours\.json|vector-tiles\.json)(?:\?|$)/i.test(urlStr);
}

async function ensureTileLruLoaded() {
  if (tileLruLoaded) return;
  if (tileLruLoadPromise) return tileLruLoadPromise;
  tileLruLoadPromise = caches.open(TILE_META_CACHE)
    .then((metaCache) => metaCache.match(TILE_META_KEY))
    .then((res) => (res ? res.json() : null))
    .then((entries) => {
      if (Array.isArray(entries)) {
        for (let i = 0; i < entries.length; i++) {
          const item = entries[i];
          if (item && typeof item[0] === 'string' && typeof item[1] === 'number' && !tileLruMap.has(item[0])) {
            tileLruMap.set(item[0], item[1]);
          }
        }
      }
    })
    .catch(() => {})
    .finally(() => {
      tileLruLoaded = true;
      tileLruLoadPromise = null;
    });
  return tileLruLoadPromise;
}

function scheduleTileLruFlush() {
  if (tileLruFlushTimer) return;
  tileLruFlushTimer = setTimeout(async () => {
    tileLruFlushTimer = null;
    if (!tileLruDirty) return;
    tileLruDirty = false;
    try {
      const metaCache = await caches.open(TILE_META_CACHE);
      const serialized = JSON.stringify(Array.from(tileLruMap.entries()));
      await metaCache.put(
        TILE_META_KEY,
        new Response(serialized, { headers: { 'Content-Type': 'application/json' } })
      );
    } catch (_) {}
  }, 1500);
}

function recordTileAccess(urlStr) {
  if (!urlStr) return;
  tileLruMap.set(urlStr, Date.now());
  tileLruDirty = true;
  scheduleTileLruFlush();
}

async function trimTileCacheIfNeeded(force = false) {
  tileCacheWriteCounter++;
  if (!force && tileCacheWriteCounter % 50 !== 0) return;
  try {
    await ensureTileLruLoaded();
    const cache = await caches.open(TILE_CACHE_NAME);
    const keys = await cache.keys();
    if (keys.length <= MAX_TILE_CACHE_ENTRIES) return;

    const excess = keys.length - MAX_TILE_CACHE_ENTRIES;
    const evictCandidates = [];
    for (let i = 0; i < keys.length; i++) {
      const req = keys[i];
      if (isProtectedTileAsset(req.url)) continue;
      evictCandidates.push({
        req,
        lastUsed: tileLruMap.get(req.url) || 0
      });
    }
    evictCandidates.sort((a, b) => a.lastUsed - b.lastUsed);
    const toDelete = evictCandidates.slice(0, excess);
    await Promise.all(toDelete.map(({ req }) => {
      tileLruMap.delete(req.url);
      return cache.delete(req);
    }));
    tileLruDirty = true;
    scheduleTileLruFlush();
  } catch (e) {}
}

const APP_SHELL = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'grades.js',
  'manifest.json',
  'sportdex-logo.png',
  'carabiner-icon.png',
  'carabiner-icon-light.png',
  'apple-touch-icon.png',
  'favicon.ico',
  'favicon-32x32.png',
  'favicon-16x16.png',
  'icon-192.png',
  'icon-512.png',
  'icon-512-maskable.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== TILE_CACHE_NAME && key !== TILE_META_CACHE) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => ensureTileLruLoaded()).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || !event.ports || !event.ports[0]) return;
  if (data.type === 'GET_TILE_CACHE_STATS') {
    caches.open(TILE_CACHE_NAME).then(async (cache) => {
      const keys = await cache.keys();
      event.ports[0].postMessage({ count: keys.length, max: MAX_TILE_CACHE_ENTRIES });
    }).catch(() => event.ports[0].postMessage({ count: 0, max: MAX_TILE_CACHE_ENTRIES }));
  } else if (data.type === 'CLEAR_TILE_CACHE') {
    tileCacheHandlePromise = null;
    Promise.all([caches.delete(TILE_CACHE_NAME), caches.delete(TILE_META_CACHE)]).then(() => {
      tileLruMap.clear();
      tileLruDirty = false;
      event.ports[0].postMessage({ cleared: true });
    }).catch(() => event.ports[0].postMessage({ cleared: false }));
  }
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests or Supabase/API calls
  if (event.request.method !== 'GET' || url.hostname.includes('supabase.co')) {
    return;
  }

  // Persistenter LRU-Tile-Cache:
  // - Reguläre Kacheln (Raster/PBF/DEM): echtes Cache-First + LRU-Touch (spart Bandbreite & schützt Heimrevier)
  // - Style-/TileJSON-Metadaten: Stale-While-Revalidate + geschützt vor Verdrängung
  const isProxiedTile = url.origin === self.location.origin && url.pathname.startsWith('/tiles/') && !url.pathname.endsWith('/_health');
  if ((isMapTileHostname(url.hostname) || isProxiedTile) && event.request.mode !== 'no-cors') {
    const shouldRevalidate = isRevalidatableTileJson(event.request.url);
    event.respondWith(
      getTileCacheHandle().then(async (cache) => {
        await ensureTileLruLoaded();
        const cached = await cache.match(event.request);
        const fetchAndStore = () => fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type !== 'opaque') {
            try {
              cache.put(event.request, networkResponse.clone()).catch(() => {});
              recordTileAccess(event.request.url);
              trimTileCacheIfNeeded(false);
            } catch (e) {}
          }
          return networkResponse;
        }).catch(() => null);

        if (cached && cached.type !== 'opaque' && cached.status === 200) {
          recordTileAccess(event.request.url);
          if (shouldRevalidate) event.waitUntil(fetchAndStore());
          return cached;
        }
        return (await fetchAndStore()) || new Response('', { status: 504 });
      })
    );
    return;
  }

  // Network-First für Navigation und Skripte/Styles, damit Updates sofort auf Handys/Tablets ankommen
  const isCodeAsset = event.request.mode === 'navigate' ||
                      url.pathname.endsWith('.html') ||
                      url.pathname.endsWith('.js') ||
                      url.pathname.endsWith('.css') ||
                      url.pathname.endsWith('/') ||
                      url.pathname.includes('/data/snow-');

  if (isCodeAsset) {
    event.respondWith(
      fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        return caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === 'navigate') {
            return caches.match('index.html');
          }
          return null;
        });
      })
    );
    return;
  }

  // Cache-First für Bilder, Icons und statische Assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) return cachedResponse;
      return fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});
