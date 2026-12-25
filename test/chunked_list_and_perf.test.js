import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');

function extractJsFunction(source, name) {
  const startMatch = source.match(new RegExp(`(?:async\\s+)?function\\s+${name}\\s*\\(`));
  if (!startMatch) throw new Error(`Function ${name} not found`);
  const startIdx = startMatch.index;
  const braceIdx = source.indexOf(')', startIdx);
  const bodyStart = source.indexOf('{', braceIdx);
  let depth = 0;
  for (let i = bodyStart; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(startIdx, i + 1);
    }
  }
  throw new Error(`Could not find end of ${name}`);
}

describe('Performance optimizations (Chunked DOM, Zero-Reflow Sticky Headers, Lazy Libs)', () => {
  it('removes eager heic2any and exifr script tags from index.html and loads them lazily', () => {
    expect(indexHtml).not.toMatch(/<script[^>]*heic2any/i);
    expect(indexHtml).not.toMatch(/<script[^>]*exifr/i);
    expect(appJs).toContain('function ensureHeic2AnyLoaded()');
    expect(appJs).toContain('function ensureExifrLoaded()');
    expect(appJs).toContain('await ensureHeic2AnyLoaded();');
    expect(appJs).toContain('await ensureExifrLoaded();');
  });

  it('deduplicates concurrent lazy script loads and clears cache on error', async () => {
    const appended = [];
    const fakeDoc = {
      head: {
        appendChild(el) {
          appended.push(el);
        }
      },
      querySelector: () => null,
      createElement: () => ({ addEventListener() {} })
    };
    const sandbox = vm.runInNewContext(`
      const _lazyScriptPromises = new Map();
      ${extractJsFunction(appJs, 'loadExternalScriptOnce')}
      ({ loadExternalScriptOnce, _lazyScriptPromises });
    `, { document: fakeDoc, Map, Promise });

    let ready = false;
    const p1 = sandbox.loadExternalScriptOnce('https://cdn.example/lib.js', () => ready);
    const p2 = sandbox.loadExternalScriptOnce('https://cdn.example/lib.js', () => ready);
    expect(p1).toBe(p2);
    expect(appended.length).toBe(1);

    appended[0].onerror();
    expect(await p1).toBe(false);
    expect(sandbox._lazyScriptPromises.size).toBe(0);

    const p3 = sandbox.loadExternalScriptOnce('https://cdn.example/lib.js', () => ready);
    expect(appended.length).toBe(2);
    ready = true;
    appended[1].onload();
    expect(await p3).toBe(true);
  });

  it('uses IntersectionObserver sentinels in updateStickyHeaders and skips scrollbar compensation on mobile/iPad', () => {
    const stickyFn = extractJsFunction(appJs, 'updateStickyHeaders');
    expect(stickyFn).toContain('new IntersectionObserver');
    expect(stickyFn).not.toContain('getBoundingClientRect');

    const initStickyFn = extractJsFunction(appJs, 'initStickyHeaderObservers');
    expect(initStickyFn).toContain('updateStickyHeadersFallback');

    const compFn = extractJsFunction(appJs, 'updateDesktopHeaderScrollbarCompensate');
    expect(compFn).toContain("is-mobile-screen");
    expect(compFn).toContain("is-ipad-screen");
  });

  it('renders only complete initial day/month chunks and expands on sentinel intersection or deep targetId', () => {
    const observers = [];
    class FakeIO {
      constructor(cb, opts) {
        this.cb = cb;
        this.opts = opts;
        this.observed = [];
        observers.push(this);
      }
      observe(el) { this.observed.push(el); }
      unobserve(el) { this.observed = this.observed.filter(x => x !== el); }
      disconnect() { this.observed = []; }
    }

    const makeEl = (tag) => ({
      tag,
      className: '',
      children: [],
      style: {},
      parentNode: null,
      attrs: {},
      setAttribute(k, v) { this.attrs[k] = v; },
      appendChild(child) {
        if (child.tag === 'fragment') {
          for (const c of child.children) this.appendChild(c);
          child.children = [];
          return;
        }
        child.parentNode = this;
        this.children.push(child);
      },
      removeChild(child) {
        this.children = this.children.filter(c => c !== child);
        child.parentNode = null;
      },
      querySelector(sel) {
        if (sel === '.list-load-sentinel') return this.children.find(c => c.className === 'list-load-sentinel') || null;
        return null;
      }
    });

    const container = makeEl('div');
    container.scrollHeight = 1200;
    container.clientHeight = 600;
    const renderedIds = [];

    const sandbox = vm.runInNewContext(`
      ${extractJsFunction(appJs, 'groupItemsByKeyInOrder')}
      ${extractJsFunction(appJs, 'disconnectChunkedListLoader')}
      ${extractJsFunction(appJs, 'attachChunkedListLoader')}
      ({ groupItemsByKeyInOrder, attachChunkedListLoader, disconnectChunkedListLoader });
    `, {
      IntersectionObserver: FakeIO,
      document: {
        createElement: (tag) => makeEl(tag),
        createDocumentFragment: () => makeEl('fragment')
      },
      refreshIcons: () => {},
      initStickyHeaderObservers: () => {},
      updateStickyHeaders: () => {},
      Map, Array, String, Math
    });

    // 10 days x 15 climbs = 150 climbs
    const items = [];
    for (let d = 1; d <= 10; d++) {
      const date = `2026-12-${String(d).padStart(2, '0')}`;
      for (let i = 0; i < 15; i++) {
        items.push({ id: d * 100 + i, date });
      }
    }
    const groups = sandbox.groupItemsByKeyInOrder(items, (x) => x.date);
    expect(groups[0].key).toBe('2026-12-10');
    expect(groups[9].key).toBe('2026-12-01');

    sandbox.attachChunkedListLoader(container, groups, {
      initialChunkSize: 40,
      nextChunkSize: 40,
      renderGroupSlice: (frag, slice) => {
        slice.forEach(s => {
          renderedIds.push(s.id);
          frag.appendChild(makeEl('card'));
        });
      }
    });

    // 3 complete days = 45 items (first >= 40), far less than 150
    expect(renderedIds.length).toBe(45);
    expect(container.querySelector('.list-load-sentinel')).toBeTruthy();

    // Trigger sentinel -> loads next 3 days (45 more -> 90 total)
    observers[0].cb([{ isIntersecting: true }]);
    expect(renderedIds.length).toBe(90);

    // Deep targetId on day 2 (135th item) renders immediately up to that whole day
    const renderedDeep = [];
    sandbox.attachChunkedListLoader(container, groups, {
      initialChunkSize: 40,
      nextChunkSize: 40,
      targetId: 200,
      renderGroupSlice: (frag, slice) => {
        slice.forEach(s => {
          renderedDeep.push(s.id);
          frag.appendChild(makeEl('card'));
        });
      }
    });
    expect(renderedDeep).toContain(200);
    expect(renderedDeep.length).toBe(135);

    // Exhaust remaining items -> sentinel disappears
    observers[observers.length - 1].cb([{ isIntersecting: true }]);
    expect(renderedDeep.length).toBe(150);
    expect(container.querySelector('.list-load-sentinel')).toBeNull();
  });

  it('reduces 3D DEM maxzoom on mobile, sharpens pixelRatio, viewport-culls 3D peak markers, and optimizes mobile zoom', () => {
    expect(appJs).toContain('function isCompactMobile3DViewport()');
    expect(appJs).toContain('const terrainMaxZoom = isMobileDem ? 11 : 14;');
    expect(appJs).toContain('antialias: !isMobile3D');
    expect(appJs).toContain('cancelPendingTileRequestsWhileZooming: isMobile3D');
    expect(appJs).toContain('Math.min(dpr, isMobile3D ? 1.25 : 1.75)');
    expect(appJs).toContain('cachedBergfex3DVectorStyleMobile');
    expect(appJs).toContain('mobile3DDropIds');
    expect(appJs).toContain("pixelRatio: Math.min(window.devicePixelRatio || 1, (typeof isCompactMobile3DViewport === 'function' && isCompactMobile3DViewport()) ? 1.4 : 1.75)");
    expect(appJs).toContain('preserveDrawingBuffer: true');

    // Mobile zoom optimizations: capped 3D snow maxzoom, lighter mobile buildings/contours, skipped readPixels during interaction
    expect(appJs).toContain("const snowMaxZoom = (typeof isCompactMobile3DViewport === 'function' && isCompactMobile3DViewport()) ? 12 : 13;");
    expect(appJs).toContain('maxzoom: snowMaxZoom');
    expect(appJs).toContain('l.minzoom = Math.max(l.minzoom || 0, isMobileDem ? 14 : 13);');
    expect(appJs).toContain("l.paint['fill-extrusion-vertical-gradient'] = !isMobileDem;");
    expect(appJs).toContain('l.minzoom = Math.max(l.minzoom || 0, isMobileDem ? 13 : 12.5);');
    expect(appJs).toContain("l.layout['line-join'] = isMobileDem ? 'miter' : 'round';");
    expect(appJs).toContain('if (isInteracting3D || map3d._sportdexIsZooming) return;');
    expect(appJs).toContain('}, isMobile3D ? 15000 : 8000);');

    // SnowSeamlessLayer skips RAM redraw during mobile pinch-zoom (CSS scale only until moveend/viewreset)
    const snowFn = extractJsFunction(appJs, 'createSportdexSnowTileLayer');
    expect(snowFn).toContain("if (typeof isCompactMobile3DViewport === 'function' && isCompactMobile3DViewport()) return;");

    // Mobile CSS disables expensive live backdrop-filter blur over map overlays without breaking light theme
    expect(styleCss).toContain('.peak-3d-stem');
    expect(styleCss).toContain('transform-origin: center bottom;');
    expect(styleCss).toContain('body:not(.light-theme) #detail-modal .map-tools-overlay');
    expect(styleCss).toContain('body:not(.light-theme) #gpx-fix-map.fullscreen-mode .gpx-fix-fs-floating-bar');
    expect(styleCss).toContain('.sportdex-map-switcher-popover');

    // Mobile returns true & lowers DEM; desktop returns false
    const mobileEnv = vm.runInNewContext(`
      ${extractJsFunction(appJs, 'isCompactMobile3DViewport')}
      isCompactMobile3DViewport();
    `, { window: { innerWidth: 390, innerHeight: 844 }, document: { body: { classList: { contains: () => true } } } });
    expect(mobileEnv).toBe(true);

    const desktopEnv = vm.runInNewContext(`
      ${extractJsFunction(appJs, 'isCompactMobile3DViewport')}
      isCompactMobile3DViewport();
    `, { window: { innerWidth: 1440, innerHeight: 900 }, document: { body: { classList: { contains: () => false } } } });
    expect(desktopEnv).toBe(false);

    // 3D peak marker viewport culling only mounts peaks inside visible bounds (+12% margin) with GPU-only transforms
    const peakFn = extractJsFunction(appJs, 'update3DPeakMarkers');
    expect(peakFn).toContain('map3d.getBounds()');
    expect(peakFn).toContain('st.marker.remove()');
    expect(peakFn).toContain('st._lastStyleSig !== styleSig');
    expect(peakFn).toContain('scaleY(');
    expect(peakFn).not.toContain('stemEl.style.height');
    expect(peakFn).not.toContain('interactivePinEl.style.filter');
    expect(peakFn).toContain('skipOpacityDuringZoom');
    expect(peakFn).not.toMatch(/\.setLngLat\(\[item\.lon,\s*item\.lat\]\)\s*\.addTo\(map3d\)/);
  });
});
