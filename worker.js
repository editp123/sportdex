/**
 * Cloudflare Worker für SportDex + Edge Tile Proxy (/tiles/<hostKey>/<path>)
 * Statische Dateien werden direkt über env.ASSETS (Cloudflare Edge Assets) ausgeliefert;
 * Kartenkacheln & Mapterhorn-DEMs werden über /tiles/ per HTTP/3 inkl. Edge-Caching geproxyt.
 */
const UPSTREAM_HOSTS = {
  bfx: 'https://tiles.bergfex.at',
  bfxp: 'https://tiles-preview.bergfex.at',
  dem: 'https://tiles.mapterhorn.com',
  otma: 'https://a.tile.opentopomap.org',
  otmb: 'https://b.tile.opentopomap.org',
  otmc: 'https://c.tile.opentopomap.org',
  esris: 'https://server.arcgisonline.com',
  esrisv: 'https://services.arcgisonline.com',
  wmt: 'https://tile.waymarkedtrails.org'
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname.startsWith('/tiles/')) {
      const subPath = url.pathname.slice('/tiles/'.length);
      const segments = subPath.split('/').filter(Boolean);

      if (segments.length === 1 && segments[0] === '_health') {
        return new Response('ok', {
          status: 200,
          headers: {
            'Content-Type': 'text/plain',
            'Cache-Control': 'public, max-age=3600',
            'X-Sportdex-Tile-Proxy': '1'
          }
        });
      }

      const hostKey = segments[0];
      const baseOrigin = UPSTREAM_HOSTS[hostKey];
      if (!baseOrigin || segments.length < 2) {
        return new Response('Not found', { status: 404 });
      }

      const rest = segments.slice(1);
      if (rest.some((s) => !s || s === '..' || s.includes('\\'))) {
        return new Response('Invalid path', { status: 400 });
      }

      const upstreamUrl = `${baseOrigin}/${rest.join('/')}${url.search || ''}`;
      const isStyle = rest[rest.length - 1] === 'style.json';

      try {
        const upstreamRes = await fetch(upstreamUrl, {
          headers: {
            'Accept': request.headers.get('Accept') || '*/*',
            'User-Agent': 'SportDex-TileProxy/1.0'
          },
          cf: {
            cacheEverything: true,
            cacheTtl: isStyle ? 300 : 86400
          }
        });

        const headers = new Headers();
        const ct = upstreamRes.headers.get('Content-Type');
        if (ct) headers.set('Content-Type', ct);
        // Content-Encoding absichtlich nicht manuell kopieren: Cloudflare Workers fetch() dekomprimiert
        // Upstream-Gzip transparent; ein verbliebenes Content-Encoding-Header führt zu ERR_CONTENT_DECODING_FAILED.
        headers.set('Access-Control-Allow-Origin', '*');
        headers.set(
          'Cache-Control',
          upstreamRes.ok
            ? (isStyle ? 'public, max-age=300, stale-while-revalidate=3600' : 'public, max-age=86400, stale-while-revalidate=604800')
            : 'no-store'
        );

        return new Response(upstreamRes.body, {
          status: upstreamRes.status,
          headers
        });
      } catch (err) {
        return new Response('Upstream error', { status: 502 });
      }
    }

    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not found', { status: 404 });
  }
};
