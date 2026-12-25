import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

describe('Bergfex 3D Vector Style & Fullscreen Button Tests', () => {
  let ctx;

  beforeAll(() => {
    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    ctx = {
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      L: {
        divIcon: () => ({}),
        Layer: { extend: () => function(){} },
        TileLayer: function(){}
      },
      window: {
        devicePixelRatio: 1,
        addEventListener: () => {},
        location: { search: '' }
      },
      document: {
        addEventListener: () => {},
        getElementById: () => null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: () => ({ style: {} }),
        body: { appendChild: () => {}, removeChild: () => {}, classList: { add: () => {}, remove: () => {} } },
        documentElement: { classList: { add: () => {}, remove: () => {} } }
      },
      console: console,
      setTimeout: setTimeout,
      clearTimeout: clearTimeout,
      Math: Math,
      Number: Number,
      Array: Array,
      Object: Object,
      parseFloat: parseFloat,
      parseInt: parseInt,
      isNaN: isNaN,
      Infinity: Infinity,
      JSON: JSON
    };
    ctx.window.document = ctx.document;
    ctx.window.localStorage = ctx.localStorage;
    vm.createContext(ctx);
    vm.runInContext(appCode, ctx);
  });

  it('getBergfex3DVectorStyle should generate pure 3D vector style with billboarded symbols, 3D buildings, and global-terrain', () => {
    expect(typeof ctx.getBergfex3DVectorStyle).toBe('function');

    const mockStyle = {
      version: 8,
      sources: {
        vector_tiles: { type: 'vector', tiles: ['https://tiles.bergfex.at/data/vector-tiles/{z}/{x}/{y}.pbf'] },
        contours: { type: 'vector', tiles: ['https://tiles.bergfex.at/data/contours/{z}/{x}/{y}.pbf'] }
      },
      layers: [
        { id: 'contour', type: 'line', source: 'contours' },
        { id: 'peaks-icon-high', type: 'symbol', source: 'vector_tiles', layout: { 'text-field': 'Peak' }, paint: { 'text-color': '#000' } },
        { id: 'saddles', type: 'symbol', source: 'vector_tiles', layout: { 'text-field': 'Saddle' }, paint: { 'text-color': '#000' } },
        { id: 'buildings name', type: 'symbol', source: 'vector_tiles', layout: { 'text-field': 'Building' }, paint: { 'text-color': '#000' } },
        { id: 'buildings', type: 'fill-extrusion', 'source-layer': 'building', paint: { 'fill-extrusion-height': 8 } },
        { id: 'slope-north_america', type: 'raster', source: 'slope-north_america' }
      ]
    };

    const style3d = ctx.getBergfex3DVectorStyle(mockStyle);
    expect(style3d).toBeDefined();
    // Sources check: pure vector sources + global-terrain (NO base-raster!)
    expect(style3d.sources['vector_tiles']).toBeDefined();
    expect(style3d.sources['contours']).toBeDefined();
    expect(style3d.sources['global-terrain']).toBeDefined();
    expect(style3d.sources['global-terrain'].type).toBe('raster-dem');
    expect(style3d.sources['base-raster']).toBeUndefined();

    // Check symbol billboard alignment (floating upright above peaks and buildings)
    const peakLayer = style3d.layers.find(l => l.id === 'peaks-icon-high');
    expect(peakLayer.layout['text-pitch-alignment']).toBe('viewport');
    expect(peakLayer.layout['icon-pitch-alignment']).toBe('viewport');
    expect(peakLayer.paint['text-halo-color']).toBe('#ffffff');
    expect(peakLayer.paint['text-halo-width']).toBe(2.0);

    const saddleLayer = style3d.layers.find(l => l.id === 'saddles');
    expect(saddleLayer.layout['text-pitch-alignment']).toBe('viewport');
    expect(saddleLayer.layout['icon-pitch-alignment']).toBe('viewport');

    const bldNameLayer = style3d.layers.find(l => l.id === 'buildings name');
    expect(bldNameLayer.layout['text-pitch-alignment']).toBe('viewport');
    expect(bldNameLayer.layout['icon-pitch-alignment']).toBe('viewport');

    // Check 3D building extrusion & contour/POI minzoom optimizations (buildings stay 3D at close zoom)
    const bldLayer = style3d.layers.find(l => l.id === 'buildings');
    expect(bldLayer.type).toBe('fill-extrusion');
    expect(bldLayer.paint['fill-extrusion-height']).toBeDefined();
    expect(bldLayer.paint['fill-extrusion-opacity']).toBe(1);
    expect(bldLayer.paint['fill-extrusion-vertical-gradient']).toBe(true);
    expect(bldLayer.minzoom).toBe(13);
    expect(bldLayer.maxzoom).toBeUndefined();
    expect(JSON.stringify(bldLayer.filter)).toContain('construction');
    expect(style3d.layers.find(l => l.id === 'buildings-flat')).toBeUndefined();

    // Check overseas and unneeded layers pruned
    expect(style3d.layers.find(l => l.id === 'slope-north_america')).toBeUndefined();
    expect(style3d.sources['slope-north_america']).toBeUndefined();
    expect(style3d.sources['global-terrain'].maxzoom).toBe(14);

    // Check contour layers preserved untouched and optimized for close-zoom
    const contourLayer = style3d.layers.find(l => l.id === 'contour');
    expect(contourLayer).toBeDefined();
    expect(contourLayer.source).toBe('contours');
    expect(contourLayer.minzoom).toBe(12.5);
    expect(contourLayer.paint['line-color']).toBe('hsl(30, 35%, 19%)');
  });

  it('stats map reuse helpers preserve active user viewport & skip teardown on identical data', () => {
    const handlers = {};
    let invalidateCount = 0;
    const container = { id: 'peaks-map', style: {} };
    const mapInst = {
      _container: container,
      getCenter: () => ({ lat: 47.2, lng: 11.4 }),
      getZoom: () => 15,
      invalidateSize: () => { invalidateCount++; },
      on: (evts, fn) => { evts.split(' ').forEach(e => { handlers[e] = fn; }); }
    };

    ctx.bindStatsMapUserInteraction(mapInst, 'all|Sig1', 'all');
    expect(mapInst._sportdexUserInteracted).toBe(false);

    // Same data signature reuses existing map without tearing down
    const reused = ctx.tryReuseStatsMapInstance(mapInst, container, 'peaks-map', null, null, 'all|Sig1');
    expect(reused).toBe(true);
    expect(invalidateCount).toBe(1);

    // Changed data signature triggers update
    expect(ctx.tryReuseStatsMapInstance(mapInst, container, 'peaks-map', null, null, 'all|Sig2')).toBe(false);

    // Programmatic bounds do not mark user interaction; real drag/zoom does
    mapInst._sportdexApplyingBounds = true;
    handlers.zoomstart();
    expect(mapInst._sportdexUserInteracted).toBe(false);
    mapInst._sportdexApplyingBounds = false;
    handlers.dragstart();
    expect(mapInst._sportdexUserInteracted).toBe(true);

    const saved = ctx.captureStatsMapSavedView(mapInst, 'all');
    expect(saved).toEqual({ center: { lat: 47.2, lng: 11.4 }, zoom: 15 });
    expect(ctx.captureStatsMapSavedView(mapInst, '365')).toBeNull();
  });

  it('calculateKmPointsFromCoords should generate km marker points at 1km intervals', () => {
    expect(typeof ctx.calculateKmPointsFromCoords).toBe('function');
    // Coords approximately 2.5 km apart (0.01 deg latitude ~ 1.11 km)
    const sampleCoords = [
      [13.0400, 47.8000],
      [13.0400, 47.8100], // ~1.11 km -> yields km 1
      [13.0400, 47.8200], // ~2.22 km -> yields km 2
      [13.0400, 47.8250]  // ~2.78 km
    ];
    const kmPoints = ctx.calculateKmPointsFromCoords(sampleCoords, 'metric');
    expect(kmPoints.length).toBe(2);
    expect(kmPoints[0].unit).toBe(1);
    expect(kmPoints[1].unit).toBe(2);
    expect(kmPoints[0].lat).toBeCloseTo(47.8100, 2);
    expect(kmPoints[1].lat).toBeCloseTo(47.8200, 2);
  });

  it('toggleCardMapFullscreen toggles button text between Vollbild and Minimieren', () => {
    let innerHTML = '<span>Vollbild</span>';
    let classList = new Set();
    const mockBtn = {
      set innerHTML(val) { innerHTML = val; },
      get innerHTML() { return innerHTML; },
      classList: {
        add: (c) => classList.add(c),
        remove: (c) => classList.delete(c),
        toggle: (c, force) => {
          if (force !== undefined) {
            if (force) classList.add(c); else classList.delete(c);
          } else {
            if (classList.has(c)) classList.delete(c); else classList.add(c);
          }
        },
        contains: (c) => classList.has(c)
      },
      title: 'Vollbild'
    };

    let wrapperClasses = new Set();
    const mockWrapper = {
      classList: {
        toggle: (c) => {
          if (wrapperClasses.has(c)) wrapperClasses.delete(c);
          else wrapperClasses.add(c);
        },
        contains: (c) => wrapperClasses.has(c),
        remove: (c) => wrapperClasses.delete(c)
      },
      querySelector: () => mockBtn
    };

    ctx.document.getElementById = (id) => (id === 'peaks-map-wrapper' ? mockWrapper : null);

    const toggleFn = ctx.window.toggleCardMapFullscreen || ctx.toggleCardMapFullscreen;
    expect(typeof toggleFn).toBe('function');

    // 1st toggle: activate fullscreen -> button must say Minimieren
    toggleFn('peaks-map-wrapper', 'peaks-map');
    expect(mockBtn.innerHTML).toContain('Minimieren');

    // 2nd toggle: deactivate fullscreen -> button must say Vollbild
    toggleFn('peaks-map-wrapper', 'peaks-map');
    expect(mockBtn.innerHTML).toContain('Vollbild');
  });

  it('reuses warm 3D MapLibre instance across 2D <-> 3D toggles and simplifies dense 3D tracks while keeping 3D buildings & lines', () => {
    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const swCode = fs.readFileSync(path.resolve(__dirname, '../sw.js'), 'utf-8');
    const htmlCode = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');

    expect(htmlCode).toContain('https://tiles.mapterhorn.com');
    expect(swCode).toContain('TILE_CACHE_NAME');
    expect(swCode).toContain('tiles.mapterhorn.com');
    expect(swCode).toContain('tiles.bergfex.at');

    // Dual-sharded hillshading & pruned unused overseas layers at init time
    expect(appCode).toContain('tiles-preview.bergfex.at/data/europe-hillshading_and_landuse-12-15');
    expect(appCode).toContain('cachedBergfex3DVectorStyle');
    expect(appCode).toContain('warm3DCache');
    expect(appCode).toContain('maxTileCacheSize: isMobile3D ? 64 : 96');
    expect(appCode).toContain('pauseHidden2DVectorLayers');
    expect(appCode).toContain('preserveDrawingBuffer: true');
    expect(appCode).toContain('is3DMapHealthy');
    expect(appCode).toContain('#bae6fd');
    expect(swCode).toContain('sportdex-tiles-v2');

    // Dense 3D track thinning works accurately on [lng, lat] pairs
    const densePts = Array.from({ length: 2400 }, (_, i) => [13.0 + i * 0.0001, 47.5]);
    const getTrackPoints = () => densePts;
    const parsed = ctx.parseAndSimplify3DTrack(getTrackPoints, { tourColor: '#38bdf8' });
    expect(parsed.geojsonFeatures.length).toBe(1);
    expect(parsed.geojsonFeatures[0].geometry.coordinates.length).toBeLessThan(100);
  });

  it('uses pure vector Bergfex 3D style (no double raster labels), direct worker DEMs, consistent rotation, and balanced 3D recenter', () => {
    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const swCode = fs.readFileSync(path.resolve(__dirname, '../sw.js'), 'utf-8');
    const htmlCode = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    const proxyCode = fs.readFileSync(path.resolve(__dirname, '../worker.js'), 'utf-8');
    const wranglerCode = fs.readFileSync(path.resolve(__dirname, '../wrangler.jsonc'), 'utf-8');

    // 1. Edge tile proxy (Cloudflare Worker + Static Assets) & SW support
    expect(wranglerCode).toContain('"main": "./worker.js"');
    expect(wranglerCode).toContain('"binding": "ASSETS"');
    expect(proxyCode).toContain('async fetch(request, env)');
    expect(proxyCode).toContain('https://tiles.bergfex.at');
    expect(proxyCode).toContain('https://tiles.mapterhorn.com');
    expect(proxyCode).toContain('X-Sportdex-Tile-Proxy');
    expect(swCode).toContain("url.pathname.startsWith('/tiles/')");

    // 2. Direct worker DEM loading (no main-thread addProtocol bottleneck) + shared pre-warm
    expect(appCode).toContain('SPORTDEX_RAW_DEM_BYTES_CACHE');
    expect(appCode).toContain('schedule3DPrewarm');

    // 3. Pure vector Bergfex 3D Style (NO baked raster base labels) + micro-fill/line/POI minzoom optimizations
    const mockStyle = {
      version: 8,
      sources: {
        vector_tiles: { type: 'vector', tiles: ['https://tiles.bergfex.at/data/vector-tiles/{z}/{x}/{y}.pbf'] },
        contours: { type: 'vector', tiles: ['https://tiles.bergfex.at/data/contours/{z}/{x}/{y}.pbf'] }
      },
      layers: [
        { id: 'landuse-and-hillshade-overview', type: 'raster', source: 'hillshading-and-landuse-overview' },
        { id: 'landuse-base', type: 'fill', source: 'vector_tiles', paint: { 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0, 12, 0, 14, 0.2] } },
        { id: 'label-waterway-language', type: 'symbol', source: 'vector_tiles' },
        { id: 'contour', type: 'line', source: 'contours' },
        { id: 'sport-tennis', type: 'fill', source: 'vector_tiles' },
        { id: 'steps', type: 'line', source: 'vector_tiles' },
        { id: 'road-oneway-arrow', type: 'symbol', source: 'vector_tiles' },
        { id: 'peaks-icon-high', type: 'symbol', source: 'vector_tiles', layout: { 'text-field': 'Peak' }, paint: { 'text-color': '#000' } },
        { id: 'buildings', type: 'fill-extrusion', source: 'vector_tiles', 'source-layer': 'building', paint: { 'fill-extrusion-height': 8 } }
      ]
    };
    const vec3d = ctx.getBergfex3DVectorStyle(mockStyle);
    expect(vec3d.sources['base-raster']).toBeUndefined();
    expect(vec3d.sources['global-terrain'].tiles[0]).toContain('tiles.mapterhorn.com');
    expect(vec3d.sources['global-terrain'].maxzoom).toBe(14);
    expect(vec3d.terrain).toEqual({ source: 'global-terrain', exaggeration: 1.15 });
    expect(proxyCode).not.toContain("headers.set('Content-Encoding'");
    expect(vec3d.layers.find((l) => l.id === 'landuse-and-hillshade-overview')?.maxzoom).toBe(12);
    expect(vec3d.layers.find((l) => l.id === 'landuse-base')?.minzoom).toBe(12);
    expect(vec3d.layers.find((l) => l.id === 'buildings')?.minzoom).toBe(13);
    expect(vec3d.layers.find((l) => l.id === 'sport-tennis')?.minzoom).toBe(13);
    expect(vec3d.layers.find((l) => l.id === 'steps')?.minzoom).toBe(13);
    expect(vec3d.layers.find((l) => l.id === 'road-oneway-arrow')?.minzoom).toBe(14);
    expect(vec3d.layers.find((l) => l.id === 'peaks-icon-high')?.layout['text-pitch-alignment']).toBe('viewport');

    // All ground draped layers MUST form a single contiguous block before buildings/circles/symbols (1 RenderToTexture stack)
    const drapedSet = new Set(['background', 'raster', 'fill', 'line', 'hillshade']);
    let seenNonDraped = false;
    let stackTransitions = 0;
    for (const l of vec3d.layers) {
      if (drapedSet.has(l.type)) {
        if (seenNonDraped) stackTransitions++;
      } else {
        seenNonDraped = true;
      }
    }
    expect(stackTransitions).toBe(0);

    // 4. Stable MapLibre 4.7.1 + WebGL context loss guard + unified non-inverted rotation + keep in-flight tiles
    expect(htmlCode).toContain('maplibre-gl@4.7.1');
    expect(htmlCode).toContain('maplibre-gl-leaflet@0.0.22');
    expect(appCode).toContain('dragRotate: false');
    expect(appCode).toContain('cancelPendingTileRequestsWhileZooming: isMobile3D');
    expect(appCode).toContain('webglcontextlost');

    // 5. 3D recenter resets pitch & bearing to 0 (2D orientation) and matches 2D center/zoom when supplied
    let capturedBoundsOpts = null;
    let flewTo = null;
    const mockMap3d = {
      getContainer: () => ({ clientWidth: 800, clientHeight: 480 }),
      getPitch: () => 25,
      getBearing: () => 15,
      cameraForBounds: (_b, o) => {
        capturedBoundsOpts = o;
        return { center: { lng: 13.05, lat: 47.55 }, zoom: 13.8 };
      },
      flyTo: (opts) => { flewTo = opts; }
    };
    const ok = ctx.recenterActive3DMap(mockMap3d, [[13.0, 47.5], [13.1, 47.6]], { top: 30, bottom: 30, left: 30, right: 55 });
    expect(ok).toBe(true);
    expect(capturedBoundsOpts.bearing).toBe(0);
    expect(flewTo.zoom).toBe(13.8);
    expect(flewTo.pitch).toBe(0);
    expect(flewTo.bearing).toBe(0);

    const okExact = ctx.recenterActive3DMap(mockMap3d, null, { targetCenter: [13.123, 47.456], targetZoom: 12 });
    expect(okExact).toBe(true);
    expect(flewTo.center).toEqual([13.123, 47.456]);
    expect(flewTo.zoom).toBe(12);
    expect(flewTo.pitch).toBe(0);
    expect(flewTo.bearing).toBe(0);

    // 6. 3D WebGL context health guard detects lost contexts, zero-sized canvases, and NaN cameras
    expect(ctx.is3DMapHealthy({
      _removed: false,
      getCanvas: () => ({ width: 800, height: 600, getContext: () => ({ isContextLost: () => false }) }),
      getCenter: () => ({ lng: 13.0, lat: 47.5 }),
      getZoom: () => 12
    })).toBe(true);
    expect(ctx.is3DMapHealthy({
      _removed: false,
      getCanvas: () => ({ width: 800, height: 600, getContext: () => ({ isContextLost: () => true }) }),
      getCenter: () => ({ lng: 13.0, lat: 47.5 }),
      getZoom: () => 12
    })).toBe(false);
    expect(ctx.is3DMapHealthy({
      _removed: false,
      getCanvas: () => ({ width: 0, height: 0, getContext: () => ({ isContextLost: () => false }) }),
      getCenter: () => ({ lng: 13.0, lat: 47.5 }),
      getZoom: () => 12
    })).toBe(false);

    // Tab resume blank-canvas, 2D L.MaplibreGL resume protection & terrain RTT invalidation helpers
    expect(appCode).toContain('onTabResume');
    expect(appCode).toContain('resume2DGl');
    expect(appCode).toContain('release3DInstanceSafely');
    expect(appCode).toContain('is3DCanvasBlank');
    const mockTile = { rtt: [1], rttCoords: { a: '1' }, needsTerrainPrepare: false };
    const mockTerrMap = { terrain: { sourceCache: { _tiles: { t1: mockTile } } }, painter: { terrainFacilitator: { dirty: false } } };
    ctx.invalidate3DTerrainRttCache(mockTerrMap);
    expect(mockTile.rtt).toEqual([]);
    expect(mockTile.needsTerrainPrepare).toBe(true);
    expect(mockTerrMap.painter.terrainFacilitator.dirty).toBe(true);

    // Performance optimizations: 2D+3D minzoom pruning, SW cache expansion, lazy mini-maps & heatmap smoothFactor
    expect(swCode).toContain('MAX_TILE_CACHE_ENTRIES = 1200');
    expect(appCode).toContain('applyBergfexMinZoomPruning');
    expect(appCode).toContain('IntersectionObserver');
    expect(appCode).toContain('smoothFactor: 1.0');
    const pruned2d = ctx.applyBergfexMinZoomPruning({
      layers: [
        { id: 'hidden-low', type: 'line', paint: { 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12, 0, 14, 1] } },
        { id: 'always-vis', type: 'fill', paint: { 'fill-opacity': 0.5 } }
      ]
    });
    expect(pruned2d.layers[0].minzoom).toBe(12);
    expect(pruned2d.layers[1].minzoom).toBeUndefined();
  });
});
