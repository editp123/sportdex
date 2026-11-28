const CACHE_NAME = 'sportdex-v83';
const TILE_CACHE_NAME = 'sportdex-tiles-v2';
const MAX_TILE_CACHE_ENTRIES = 1200;
let tileCacheWriteCounter = 0;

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

async function trimTileCacheIfNeeded() {
  tileCacheWriteCounter++;
  if (tileCacheWriteCounter % 100 !== 0) return;
  try {
    const cache = await caches.open(TILE_CACHE_NAME);
    const keys = await cache.keys();
    if (keys.length > MAX_TILE_CACHE_ENTRIES) {
      const excess = keys.length - MAX_TILE_CACHE_ENTRIES;
      await Promise.all(keys.slice(0, excess).map((k) => cache.delete(k)));
    }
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
          if (key !== CACHE_NAME && key !== TILE_CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests or Supabase/API calls
  if (event.request.method !== 'GET' || url.hostname.includes('supabase.co')) {
    return;
  }

  // Persistenter Instant-Cache nur für saubere CORS/Same-Origin 200-Kacheln (niemals opaque Cache-Einträge mischen)
  const isProxiedTile = url.origin === self.location.origin && url.pathname.startsWith('/tiles/') && !url.pathname.endsWith('/_health');
  if ((isMapTileHostname(url.hostname) || isProxiedTile) && event.request.mode !== 'no-cors') {
    const isStyleJson = url.pathname.endsWith('style.json');
    event.respondWith(
      caches.open(TILE_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        const networkPromise = fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type !== 'opaque') {
            try {
              cache.put(event.request, networkResponse.clone()).catch(() => {});
              trimTileCacheIfNeeded();
            } catch (e) {}
          }
          return networkResponse;
        }).catch(() => null);

        if (cached && cached.type !== 'opaque' && cached.status === 200) {
          if (isStyleJson) event.waitUntil(networkPromise);
          return cached;
        }
        return (await networkPromise) || new Response('', { status: 504 });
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
