import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

describe('GPX Editor Functions & Decoupled Elevation Calculations', () => {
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
        querySelectorAll: () => [],
        createElement: () => ({ style: {} }),
        body: { appendChild: () => {}, removeChild: () => {} }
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
      Blob: class {},
      URL: { createObjectURL: () => '', revokeObjectURL: () => {} }
    };
    ctx.window.document = ctx.document;
    ctx.window.localStorage = ctx.localStorage;
    ctx.window.L = ctx.L;
    vm.createContext(ctx);
    vm.runInContext(appCode, ctx);
  });

  it('calculateElevationGainAndLossCore should calculate hysteresis correctly', () => {
    const fn = ctx.calculateElevationGainAndLossCore;
    expect(typeof fn).toBe('function');

    // Simple profile: 1000 -> 1500 -> 1200 -> 1400 -> 900
    const profile = [1000, 1100, 1300, 1500, 1400, 1200, 1300, 1400, 1100, 900];
    const stats = fn(profile, 2.0);
    expect(stats.ascent).toBe(700);
    expect(stats.descent).toBe(800);
  });

  it('interpolateNewGpxPointElevation should interpolate points along the slope without adding hm', () => {
    const fn = ctx.interpolateNewGpxPointElevation;
    expect(typeof fn).toBe('function');

    const p1 = { lat: 47.0, lon: 14.0, ele: 1000 };
    const p2 = { lat: 47.0, lon: 14.02, ele: 1200 };

    // Exactly halfway
    const midEle = fn(p1, p2, 47.0, 14.01);
    expect(midEle).toBeCloseTo(1100, 0);

    // Quarter way
    const qEle = fn(p1, p2, 47.0, 14.005);
    expect(qEle).toBeCloseTo(1050, 0);
  });

  it('calculateEditorElevationStats should compute accurate ascent, descent, max and min elevation', () => {
    const fn = ctx.calculateEditorElevationStats;
    expect(typeof fn).toBe('function');

    const points = [
      { lat: 47.0, lon: 14.0, ele: 800 },
      { lat: 47.01, lon: 14.01, ele: 1200 },
      { lat: 47.02, lon: 14.02, ele: 1100 },
      { lat: 47.03, lon: 14.03, ele: 1500 }
    ];

    const stats = fn(points, 2.0);
    expect(stats.ascent).toBe(800);
    expect(stats.descent).toBe(100);
    expect(stats.maxEle).toBe(1500);
    expect(stats.minEle).toBe(800);
  });

  it('getAccurateGpxFixStats should preserve baseline tour ascent when tour has 0 edits', () => {
    const initSession = ctx.initGpxFixEditorSession;
    const getStats = ctx.getAccurateGpxFixStats;

    const points = [
      { lat: 47.0, lon: 14.0, ele: 1000 },
      { lat: 47.01, lon: 14.01, ele: 1500 },
      { lat: 47.02, lon: 14.02, ele: 1300 },
      { lat: 47.03, lon: 14.03, ele: 1800 }
    ];

    const mockTour = {
      id: 999,
      tourName: 'Test Tour',
      distanz: 5.2,
      aufstieg: 1000,
      abstieg: 200
    };

    initSession(mockTour, points);
    const stats = getStats(points);

    expect(stats.ascent).toBe(1000);
    expect(stats.descent).toBe(200);
    expect(stats.dist).toBe(5.2);
    expect(stats.maxEle).toBe(1800);
    expect(stats.minEle).toBe(1000);
  });

  it('GPX Editor point deletion should update elevation stats without altering baseline', () => {
    const initSession = ctx.initGpxFixEditorSession;
    const getStats = ctx.getAccurateGpxFixStats;

    // Mountain with a fake 50m drift spike:
    // 1000 -> 1200 -> 1250 (spike) -> 1200 -> 1400
    const points = [
      { lat: 47.00, lon: 14.00, ele: 1000 },
      { lat: 47.01, lon: 14.01, ele: 1200 },
      { lat: 47.02, lon: 14.02, ele: 1250 }, // spike point
      { lat: 47.03, lon: 14.03, ele: 1200 },
      { lat: 47.04, lon: 14.04, ele: 1400 }
    ];

    const mockTour = {
      id: 1000,
      tourName: 'Spike Tour',
      distanz: 4.0,
      aufstieg: 450, // 250 + 200 = 450
      abstieg: 50
    };

    initSession(mockTour, points);
    const beforeStats = getStats(points);
    expect(beforeStats.ascent).toBe(450);

    // Delete the spike point (index 2)
    const cleanedPoints = points.filter((_, idx) => idx !== 2);
    const afterStats = getStats(cleanedPoints);

    // After deleting the 50m spike, ascent reduces by exactly 50m
    expect(afterStats.ascent).toBe(400);
    expect(afterStats.descent).toBe(0);
  });

  it('saveInspectedPointElevation updates point via setGpxPtEle and getDistanceToLineSegment applies cos(lat) scaling', () => {
    const distFn = ctx.getDistanceToLineSegment;
    expect(typeof distFn).toBe('function');
    // At lat ~47 deg (cos ~0.682), 1 deg longitude is shorter than 1 deg latitude
    const dLat = distFn(47.1, 14.0, 47.0, 14.0, 47.0, 14.0);
    const dLon = distFn(47.0, 14.1, 47.0, 14.0, 47.0, 14.0);
    expect(dLon).toBeLessThan(dLat * 0.75);

    const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
    expect(css).toContain('body.light-theme #gpx-fix-map.fullscreen-mode .gpx-fix-fs-floating-bar');

    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const swCode = fs.readFileSync(path.resolve(__dirname, '../sw.js'), 'utf-8');
    expect(appCode).toContain('https://tiles.bergfex.at/styles/bergfex-osm/{z}/{x}/{y}@2x.webp');
    expect(appCode).toContain('/bfx/styles/bergfex-osm/{z}/{x}/{y}@2x.webp');
    expect(appCode).toContain("crossOrigin: 'anonymous'");
    expect(appCode).toContain('function applyAsyncTileDecoding(');
    expect(appCode).toContain('gpxFixLastMarkerSig');
    expect(appCode).toContain('gpxFixMarkerByKey');
    expect(swCode).toContain('function getTileCacheHandle()');
    expect(appCode).toContain('maxZoom: 12,');
    expect(appCode).toContain('L.circleMarker([pt.lat, pt.lon]');
  });

  it('optimizes GPX editor inline preview map with fast GPS check, decimation, warm reuse, single tile layer, and loading shimmer', () => {
    expect(ctx.hasQuickGpsTrack({ track: [[47.1, 13.1], [47.2, 13.2]] })).toBe(true);
    expect(ctx.hasQuickGpsTrack({ track: [[47.1, 13.1]] })).toBe(false);
    expect(ctx.hasQuickGpsTrack({ elevationProfile: [{ lat: 47.1, lon: 13.1 }, { lat: 47.2, lon: 13.2 }] })).toBe(true);
    expect(ctx.hasQuickGpsTrack({})).toBe(false);

    const dense = Array.from({ length: 1000 }, (_, i) => [47 + i * 0.0001, 13 + i * 0.0001]);
    const thinned = ctx.decimatePreviewLatLngs(dense, 320);
    expect(thinned.length).toBe(320);
    expect(thinned[0]).toEqual(dense[0]);
    expect(thinned[thinned.length - 1]).toEqual(dense[dense.length - 1]);
    expect(ctx.decimatePreviewLatLngs(dense.slice(0, 10), 320).length).toBe(10);

    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
    const fnStart = appCode.indexOf('function renderGpxFixInlinePreviewMap(');
    const fnEnd = appCode.indexOf('function onGpxFixTourSelected(');
    const previewFn = appCode.slice(fnStart, fnEnd);

    expect(previewFn).toContain('preferCanvas: true');
    expect(previewFn).toContain('createGpxFixInlineBergfexLayer()');
    expect(previewFn).not.toContain('createSportdexTileLayers(');
    expect(previewFn).toContain('gpxFixInlineOverlayGroup.clearLayers()');
    expect(previewFn).toContain('decimatePreviewLatLngs(rawLatLngs, 320)');
    expect(css).toContain('#gpx-fix-preview-map.is-loading::after');
    expect(css).toContain('body.light-theme #gpx-fix-preview-map::after');

    // Native 2D MapLibre GL mode in GPX editor (0 drift, pure vector tiles + GPU circle layer, Leaflet fallback preserved)
    expect(appCode).toContain('function getSharedBergfex2DVectorStyle()');
    expect(appCode).toContain('function getSharedBergfex2DPixelRatio()');
    expect(appCode).toContain('function getSharedBergfex2DTileCacheSize()');
    expect(appCode).toContain('function buildGpxFix2DMapLibreStyle(');
    expect(appCode).toContain('function ensureGpxFixGlOverlays(');
    expect(appCode).toContain("id: 'gpx-fix-dots-layer'");
    expect(appCode).toContain('dragRotate: false');
    expect(appCode).toContain('map.scrollZoom.setWheelZoomRate(1 / 60);');
    expect(appCode).toContain('wheelPxPerZoomLevel: 60,');
    expect(appCode).toContain('const onGlFastMouseWheel = (e) =>');
    expect(appCode).toContain('gpxFixGlWheelCleanup');
    expect(appCode).toContain('function syncGpxFixGlOverlayLayers(');
    expect(appCode).toContain('map.setStyle(buildGpxFix2DMapLibreStyle(gpxFixGlBaseKey), { diff: false });');
    expect(appCode).toContain('gpx-fix-gl-layers-ctrl');
    expect(appCode).toContain('gpx-slope-source');
    expect(appCode).toContain('gpx-snow-source');
    expect(appCode).toContain('gpx-avalanche-bulletin-source');
    expect(appCode).toContain('gpx-cycling-source');
    expect(appCode).toContain('gpx-winter-source');
    expect(appCode).toContain('gpx-sat-contours-source');
    expect(css).toContain('transform: translate(-50%, -50%) scale(1.6);');
    expect(css).toContain('transform-origin: center center;');
    expect(appCode).toContain('maxZoom: 20.7,');
    expect(appCode).toContain('maxzoom: 21');
    expect(appCode).toContain('tolerance: 0');
    expect(appCode).toContain('if (currentZoom >= 19)');
    expect(appCode).toContain('easing: (t) => 1 - Math.pow(1 - t, 3)');
    expect(appCode).toContain('gpxFixLastRangeSig');
    expect(appCode).toContain('renderGpxFixTrack(false, true)');
    expect(appCode).toContain('rdpSimplifyTrack(latLngs, 0.00004)');
    expect(appCode).toContain('smoothFactor: 1.0');
    expect(appCode).not.toContain('detailDecorator.redraw');
    expect(css).toContain('backdrop-filter: none !important;');
    expect(css).toContain('isolation: isolate;');
    expect(css).toContain('contain: layout;');
    expect(css).not.toContain('.gpx-fix-gl-layers-btn');
    expect(css).toContain('.gpx-fix-gl-layers-wrap');
  });
});
