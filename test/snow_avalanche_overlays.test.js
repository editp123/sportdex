import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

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

function buildOverlaySandbox(mockFetch, extraGlobals = {}) {
  const bboxMatch = appJs.match(/const EAWS_REGION_COUNTRY_BBOX = \{[\s\S]*?\};/);
  const knownMatch = appJs.match(/const KNOWN_EAWS_SEASONAL_REGIONS = \[[\s\S]*?\];/);
  const geoBboxMatch = appJs.match(/const GEOSPHERE_SNOWGRID_BBOX = \[[\s\S]*?\];/);
  const noaaBoundsMatch = appJs.match(/const NOAA_NOHRSC_BOUNDS = \[[\s\S]*?\];/);
  const euBboxMatch = appJs.match(/const EUROPE_ICON_EU_BBOX = \[[\s\S]*?\];/);
  const staticCacheMatch = appJs.match(/const SPORTDEX_STATIC_SNOW_CACHE = \{[\s\S]*?\};/);
  if (!bboxMatch || !knownMatch || !geoBboxMatch || !noaaBoundsMatch || !euBboxMatch || !staticCacheMatch) {
    throw new Error('Overlay constants not found');
  }

  const code = `
    const SPORTDEX_DEM_TILE_CACHE = new Map();
    const SPORTDEX_GEOSPHERE_CACHE = new Map();
    let sportdexGeoSphereMetaCache = { ts: 0, timeStr: '', promise: null };
    ${geoBboxMatch[0]}
    ${noaaBoundsMatch[0]}
    ${euBboxMatch[0]}
    ${staticCacheMatch[0]}
    const SPORTDEX_SNOW_TTL_MS = 60 * 60 * 1000;
    const SPORTDEX_AVALANCHE_TTL_MS = 30 * 60 * 1000;
    ${bboxMatch[0]}
    ${knownMatch[0]}
    let sportdexEawsIndexCache = { ts: 0, dateStr: '', regions: [], promise: null };
    const sportdexEawsRegionFeatureCache = new Map();
    const sportdexEawsOffSeasonCache = new Map();
    let sportdexSlfChCache = { ts: 0, features: [], promise: null, failed: false };
    let sportdexCaAvalancheCache = { ts: 0, features: [], promise: null };
    let sportdexNaAvalancheCache = { ts: 0, features: [], promise: null };
    let sportdexMergedAvalancheGeoJson = { type: 'FeatureCollection', features: [] };

    function escapeHtml(s) { return String(s || ''); }
    ${extractJsFunction(appJs, 'sportdexTileToLon')}
    ${extractJsFunction(appJs, 'sportdexTileToLat')}
    ${extractJsFunction(appJs, 'decodeTerrariumElev')}
    ${extractJsFunction(appJs, 'decodeDemBlobToElevArray')}
    ${extractJsFunction(appJs, 'sportdexFetchWithTimeout')}
    ${extractJsFunction(appJs, 'fetchRawDemTile')}
    ${extractJsFunction(appJs, 'fetchSportdexDemTile')}
    ${extractJsFunction(appJs, 'sampleDemElevBilinear')}
    ${extractJsFunction(appJs, 'sportdexSnowBboxesOverlap')}
    ${extractJsFunction(appJs, 'getGeoSphereLatestTimeStr')}
    ${extractJsFunction(appJs, 'buildGeoSphereSpatialGrid')}
    ${extractJsFunction(appJs, 'fetchGeoSphereSnowBlock')}
    ${extractJsFunction(appJs, 'getCachedGeoSphereSnowForBbox')}
    ${extractJsFunction(appJs, 'fetchGeoSphereSnowForBbox')}
    ${extractJsFunction(appJs, 'sampleGeoSphereSpatial')}
    ${extractJsFunction(appJs, 'fetchStaticSnowGrid')}
    ${extractJsFunction(appJs, 'ensureStaticSnowGridsForBbox')}
    ${extractJsFunction(appJs, 'getCachedStaticSnowGrids')}
    ${extractJsFunction(appJs, 'decodeStaticSnowPixel')}
    ${extractJsFunction(appJs, 'sampleStaticSnowLayer')}
    ${extractJsFunction(appJs, 'sampleCombinedStaticSnowField')}
    ${extractJsFunction(appJs, 'computeWmsSuppressionMask')}
    ${extractJsFunction(appJs, 'downscaleSnowSampleWithDem')}
    ${extractJsFunction(appJs, 'snowCmToRgba')}
    ${extractJsFunction(appJs, 'fillImageDataFromVertexGrid')}
    ${extractJsFunction(appJs, 'fillCanvas256FromVertex33')}
    ${extractJsFunction(appJs, 'computeSnowFromNationalField')}
    ${extractJsFunction(appJs, 'renderSportdexSnowTile')}
    ${extractJsFunction(appJs, 'parseAvalancheDangerLevel')}
    ${extractJsFunction(appJs, 'getAvalancheDangerInfo')}
    ${extractJsFunction(appJs, 'formatAvalancheProblemDe')}
    ${extractJsFunction(appJs, 'stripBulletinHtmlText')}
    ${extractJsFunction(appJs, 'getEawsRegionBbox')}
    ${extractJsFunction(appJs, 'bboxesIntersect')}
    ${extractJsFunction(appJs, 'fetchEawsDailyIndex')}
    ${extractJsFunction(appJs, 'fetchEawsRegionFeatures')}
    ${extractJsFunction(appJs, 'fetchEawsOffSeasonRegionFeatures')}
    ${extractJsFunction(appJs, 'fetchSlfChBulletinFeatures')}
    ${extractJsFunction(appJs, 'fetchCaAvalancheFeatures')}
    ${extractJsFunction(appJs, 'fetchNaAvalancheFeatures')}
    ${extractJsFunction(appJs, 'fetchWorldwideAvalancheBulletins')}

    ({
      SPORTDEX_DEM_TILE_CACHE,
      SPORTDEX_GEOSPHERE_CACHE,
      sportdexTileToLon,
      sportdexTileToLat,
      decodeTerrariumElev,
      fetchSportdexDemTile,
      sampleDemElevBilinear,
      fetchGeoSphereSnowForBbox,
      sampleGeoSphereSpatial,
      decodeStaticSnowPixel,
      sampleCombinedStaticSnowField,
      computeWmsSuppressionMask,
      snowCmToRgba,
      computeSnowFromNationalField,
      renderSportdexSnowTile,
      parseAvalancheDangerLevel,
      getAvalancheDangerInfo,
      formatAvalancheProblemDe,
      fetchWorldwideAvalancheBulletins
    });
  `;

  return vm.runInNewContext(code, {
    fetch: mockFetch,
    Map,
    Set,
    Date,
    Math,
    Array,
    Number,
    Promise,
    Error,
    AbortController,
    Float32Array,
    Uint8Array,
    setTimeout,
    clearTimeout,
    encodeURIComponent,
    ...extraGlobals
  });
}

describe('Snow depth & bulletin-based avalanche overlays', () => {
  it('disables avalanche popups, prevents zoom-out drift on maps/vector base, and removes Open-Meteo snow depth', () => {
    expect(appJs).toContain('function createSportdexCanvasGridLayer');
    expect(appJs).toContain('className = \'sportdex-snow-canvas');
    expect(appJs).toContain('function sportdexFetchWithTimeout');
    expect(appJs).toContain('fillImageDataFromVertexGrid');
    const avalancheLayerFn = extractJsFunction(appJs, 'createSportdexAvalancheLayer');
    expect(avalancheLayerFn).toContain('interactive: false');
    expect(avalancheLayerFn).not.toContain('bindPopup');
    expect(appJs).not.toContain("map3d.on('click', '3d-avalanche-bulletin-fill'");
    expect(appJs).not.toContain('buildAvalancheBulletinPopupHtml');

    // Projection lock: minZoom >= 2 + maxBounds + renderWorldCopies: true prevents low-zoom shift between Bergfex vector and GeoJSON polygons
    expect(appJs).toContain('renderWorldCopies: true');
    const createTileFn = extractJsFunction(appJs, 'createSportdexTileLayers');
    expect(createTileFn).toContain('minZoom: 1');
    for (const mapId of ['gpx-preview-map', 'peaks-map', 'heatmap-map', 'modal-map-view', 'gpx-fix-map']) {
      const idx = appJs.indexOf(`L.map('${mapId}'`);
      expect(idx).toBeGreaterThan(-1);
      const snippet = appJs.slice(idx, idx + 320);
      expect(snippet).toContain('minZoom: 2');
      expect(snippet).toContain('maxBoundsViscosity: 1.0');
    }

    // Completely Open-Meteo-free snow overlay backed by unified ICON-EU + NOAA GFS grids (+ NOAA NOHRSC in NA); seNorge WMS removed
    expect(appJs).not.toContain('api.open-meteo.com/v1/forecast');
    expect(appJs).not.toContain('MODIS_Terra_L3_Snow_Extent_8Day');
    expect(appJs).not.toContain('OBS_DEU_P1D_SH');
    expect(appJs).not.toContain('ogd-smn_meta_stations.csv');
    expect(appJs).not.toContain('NIVOSE/nivo_');
    expect(appJs).not.toContain('mobility.api.opendatahub.com');
    expect(appJs).toContain('data/snow-europe.png');
    expect(appJs).toContain('data/snow-global.png');
    expect(appJs).toContain('snowgrid_cl-v2-1d-1km');
    expect(appJs).not.toContain('seNorge_snow/sd/sd_latest.nc');
    expect(appJs).not.toContain('SENORGE_BOUNDS');
    expect(appJs).toContain('NOHRSC_Snow_Analysis');
    // Unified data source across zoom levels (no z>=8 GeoSphere jump in 2D/3D snow renderers)
    const renderTileFn = extractJsFunction(appJs, 'renderSportdexSnowTile');
    expect(renderTileFn).not.toContain('fetchGeoSphereSnowForBbox');
    const createSnowLayerFn = extractJsFunction(appJs, 'createSportdexSnowTileLayer');
    expect(createSnowLayerFn).not.toContain('fetchGeoSphereSnowForBbox');
    expect(createSnowLayerFn).not.toContain('getCachedGeoSphereSnowForBbox');
    expect(createSnowLayerFn).not.toContain('seNorge');
    // Seamless pan: larger overscan + live RAM redraw on move + cleanup on remove
    expect(createSnowLayerFn).toContain("map.on('move', this._onMove)");
    expect(createSnowLayerFn).toContain("map.off('move', this._onMove)");
    expect(createSnowLayerFn).toContain('padFrac = skipNetwork ? 0.40 : (z <= 7 ? 0.40 : 0.45)');
    expect(createSnowLayerFn).toContain('if (skipNetwork) return;');
    // Faster avalanche & tile overlay panning buffers
    expect(avalancheLayerFn).toContain('setTimeout(() => syncBulletins(m), 60)');
    expect(avalancheLayerFn).toContain('const padLat = (n - s) * 0.25;');
    expect(appJs).toContain('updateInterval: 50,');
    expect(createTileFn).toMatch(/cycling-overlay[\s\S]{0,450}keepBuffer:\s*4/);
    expect(createTileFn).toMatch(/europe-slope-11-15[\s\S]{0,450}keepBuffer:\s*4/);
    expect(createTileFn).toMatch(/waymarkedtrails\.org\/slopes[\s\S]{0,450}keepBuffer:\s*4/);
    // Seamless zoom: throttled RAM redraw during zoom + updateWhenZooming on sparse tile overlays
    expect(createSnowLayerFn).toContain('needsZoomPaint');
    expect(createTileFn).toMatch(/cycling-overlay[\s\S]{0,450}updateWhenZooming:\s*true/);
    expect(createTileFn).toMatch(/europe-slope-11-15[\s\S]{0,450}updateWhenZooming:\s*true/);
    expect(createTileFn).toMatch(/waymarkedtrails\.org\/slopes[\s\S]{0,450}updateWhenZooming:\s*true/);
    // Höhenlinien overlay: default ON, works on Bergfex OSM & Stadia Sat, controls ONLY contour layers
    expect(appJs).toContain('let contoursActive = true;');
    expect(appJs).toContain('data-overlay="contours"');
    expect(appJs).toContain('Höhenlinien');
    expect(appJs).toMatch(/Höhenlinien<\/span>\s*<span class="sportdex-card-sub">weltweit<\/span>/);
    expect(appJs).not.toContain('data-overlay="bergfex-labels"');
    expect(appJs).toContain('buildSportdexSatContoursStyle()');
    expect(appJs).toContain('3d-sat-contours-source');
    expect(styleCss).toContain('.sportdex-thumb-contours');
    expect(styleCss).toContain("url('thumb_contours.jpg')");
    expect(fs.existsSync(path.resolve(__dirname, '../thumb_contours.jpg'))).toBe(true);
    // Overlay slider prev/next arrows ignore hidden cards (e.g. Höhenlinien on OpenTopo)
    expect(appJs).toContain('cards.find(c => c.offsetWidth > 0)');
    // 3D mouse wheel zoom matches 2D Bergfex Tourenprotokoll speed (±1 zoom notch, trackpad rate 1/60)
    expect(appJs).toContain('map3d.scrollZoom.setWheelZoomRate(1 / 60);');
    expect(appJs).toContain('const on3DFastMouseWheel = (e) =>');
    expect(appJs).toContain('cleanup3DFastWheel');

    const contourEnv = vm.runInNewContext(`
      ${extractJsFunction(appJs, 'isBergfexContourLayer')}
      ${extractJsFunction(appJs, 'applyBergfexContoursVisibilityToMapLibre')}
      ({ isBergfexContourLayer, applyBergfexContoursVisibilityToMapLibre });
    `, { Array, String });

    expect(contourEnv.isBergfexContourLayer({ id: 'contour', type: 'line', source: 'contours' })).toBe(true);
    expect(contourEnv.isBergfexContourLayer({ id: 'contour100', type: 'line', source: 'contours' })).toBe(true);
    expect(contourEnv.isBergfexContourLayer({ id: 'contour-labels', type: 'symbol', source: 'contours' })).toBe(true);
    expect(contourEnv.isBergfexContourLayer({ id: 'peaks-icon-high', type: 'symbol', source: 'vector_tiles' })).toBe(false);
    expect(contourEnv.isBergfexContourLayer({ id: 'alpine_huts', type: 'symbol', source: 'vector_tiles' })).toBe(false);
    expect(contourEnv.isBergfexContourLayer({ id: 'label-city-language', type: 'symbol', source: 'vector_tiles' })).toBe(false);
    expect(contourEnv.isBergfexContourLayer({ id: 'track-3d-arrows', type: 'symbol', source: 'track-3d-source' })).toBe(false);

    const setCalls = [];
    const visState = new Map([
      ['contour', 'visible'],
      ['contour100', 'visible'],
      ['contour-labels', 'visible'],
      ['peaks-icon-high', 'visible']
    ]);
    const handlers = {};
    const fakeGl = {
      getStyle: () => ({
        layers: [
          { id: 'contour', type: 'line', source: 'contours' },
          { id: 'contour100', type: 'line', source: 'contours' },
          { id: 'contour-labels', type: 'symbol', source: 'contours' },
          { id: 'peaks-icon-high', type: 'symbol', source: 'vector_tiles' }
        ]
      }),
      getLayoutProperty: (id) => visState.get(id),
      setLayoutProperty: (id, prop, val) => { setCalls.push({ id, prop, val }); visState.set(id, val); },
      on: (ev, cb) => { handlers[ev] = cb; }
    };
    contourEnv.applyBergfexContoursVisibilityToMapLibre(fakeGl, false);
    expect(setCalls).toEqual([
      { id: 'contour', prop: 'visibility', val: 'none' },
      { id: 'contour100', prop: 'visibility', val: 'none' },
      { id: 'contour-labels', prop: 'visibility', val: 'none' }
    ]);
    // Mountain names & peaks remain untouched!
    expect(visState.get('peaks-icon-high')).toBe('visible');
    // Re-running styledata when already 'none' performs zero redundant setLayoutProperty calls (prevents loops)
    handlers.styledata();
    expect(setCalls.length).toBe(3);
    // Turning back ON restores ONLY contour layers
    contourEnv.applyBergfexContoursVisibilityToMapLibre(fakeGl, true);
    expect(visState.get('contour')).toBe('visible');
    expect(visState.get('contour100')).toBe('visible');
    expect(visState.get('contour-labels')).toBe('visible');
    expect(visState.get('peaks-icon-high')).toBe('visible');
    expect(appJs).toContain('data-overlay="snow"');
    expect(appJs).toContain('data-overlay="avalanche"');
    expect(styleCss).toContain('.sportdex-thumb-snow');
    expect(styleCss).toContain('.sportdex-thumb-avalanche');
  });

  it('integrates GeoSphere 1km, DWD WFS, MeteoSwiss OGD, and NOAA NOHRSC cleanly without Open-Meteo', async () => {
    const fetchCalls = [];
    const mockFetch = async (url) => {
      fetchCalls.push(url);
      if (url.includes('snowgrid_cl-v2-1d-1km/metadata')) {
        return { ok: true, json: async () => ({ end_time: '2026-11-26T00:00+00:00' }) };
      }
      if (url.includes('/grid/historical/snowgrid_cl-v2-1d-1km?parameters=snow_depth')) {
        return {
          ok: true,
          json: async () => ({
            features: [
              { geometry: { coordinates: [15.75, 47.72] }, properties: { parameters: { snow_depth: { data: [0.35] } } } },
              { geometry: { coordinates: [15.80, 47.75] }, properties: { parameters: { snow_depth: { data: [0.28] } } } },
              { geometry: { coordinates: [15.85, 47.78] }, properties: { parameters: { snow_depth: { data: [0.22] } } } },
              { geometry: { coordinates: [15.99, 47.75] }, properties: { parameters: { snow_depth: { data: [null] } } } }
            ]
          })
        };
      }
      if (url.includes('/timeseries/historical/snowgrid_cl-v2-1d-1km?parameters=snow_depth')) {
        return {
          ok: true,
          json: async () => ({
            features: [
              { geometry: { coordinates: [13.50, 47.50] }, properties: { parameters: { snow_depth: { data: [0.42] } } } },
              { geometry: { coordinates: [14.00, 47.80] }, properties: { parameters: { snow_depth: { data: [0.16] } } } }
            ]
          })
        };
      }
      if (url.includes('OBS_DEU_P1D_SH')) {
        return {
          ok: true,
          json: async () => ({
            features: [
              { geometry: { coordinates: [12.90, 47.77, 456] }, properties: { SDO_CODE: '100', ZEITSTEMPEL: '2026-11-26T00:00:00Z', WERT: 4 } },
              { geometry: { coordinates: [10.98, 47.42, 2960] }, properties: { SDO_CODE: '101', ZEITSTEMPEL: '2026-11-26T00:00:00Z', WERT: 110 } }
            ]
          })
        };
      }
      if (url.includes('ogd-smn_meta_datainventory.csv')) {
        return { ok: true, text: async () => 'DAV;htoauts0;1;01.01.2020;;MeteoSchweiz\n' };
      }
      if (url.includes('ogd-smn_meta_stations.csv')) {
        return {
          ok: true,
          text: async () => 'station_abbr;station_coordinates_wgs84_lat;station_coordinates_wgs84_lon;station_height_masl\nDAV;46.81;9.84;1594\n'
        };
      }
      if (url.includes('ogd-smn_dav_t_now.csv')) {
        return {
          ok: true,
          text: async () => 'station_abbr;reference_timestamp;tre200s0;htoauts0\nDAV;27.11.2026 19:00;-8.5;32\n'
        };
      }
      if (url.includes('NIVOSE/nivo_')) {
        const recentIso = new Date(Date.now() - 3600 * 1000).toISOString();
        const oldIso = '2026-03-20T07:00:00Z';
        const csv = `lat;lon;Altitude;name;validity_time;t;ht_neige\n45.445;6.978;1854;Val d Isere;${recentIso};271.15;0.64\n46.021;6.971;2196;Old Spring;${oldIso};269.15;2.10\n`;
        return { ok: true, text: async () => csv };
      }
      if (url.includes('mobility.api.opendatahub.com')) {
        return {
          ok: true,
          json: async () => ({
            data: [{ scode: 'BZ01', scoordinate: { x: 11.44, y: 46.17 }, mvalue: 28, mvalidtime: new Date().toISOString() }]
          })
        };
      }
      if (url.includes('data/snow-') || url.includes('tiles.mapterhorn.com')) {
        return { status: 200, ok: true, blob: async () => ({}) };
      }
      return { ok: false, status: 404 };
    };

    const seaData = new Uint8ClampedArray(256 * 256 * 4);
    for (let i = 0; i < seaData.length; i += 4) {
      seaData[i] = 128; seaData[i + 1] = 0; seaData[i + 2] = 0; seaData[i + 3] = 255;
    }
    const seaCanvas = {
      width: 256,
      height: 256,
      getContext: () => ({ drawImage() {}, getImageData: () => ({ data: seaData }), createImageData: () => ({ data: new Uint8ClampedArray(256 * 256 * 4) }), clearRect() {}, putImageData() {} })
    };

    const env = buildOverlaySandbox(mockFetch, {
      document: { createElement: () => seaCanvas },
      createImageBitmap: async () => ({ close() {} })
    });
    expect(env.snowCmToRgba(0)[3]).toBe(0);
    expect(env.snowCmToRgba(10)[3]).toBeGreaterThan(150);
    // High-contrast snow palette synchronized with legend (#14b8a6 -> #6366f1 -> #a855f7 -> #ec4899)
    expect(env.snowCmToRgba(2)).toEqual([20, 184, 166, 168]);
    expect(env.snowCmToRgba(25)).toEqual([99, 102, 241, 196]);
    expect(env.snowCmToRgba(100)).toEqual([168, 85, 247, 216]);
    expect(env.snowCmToRgba(250)).toEqual([236, 72, 153, 232]);
    expect(appJs).toContain('<span style="background: #14b8a6;"></span>');
    expect(appJs).toContain('<span style="background: #6366f1;"></span>');
    expect(appJs).toContain('<span style="background: #a855f7;"></span>');
    expect(appJs).toContain('<span style="background: #ec4899;"></span>');

    // Unified model (no external station networks or Open-Meteo) + DEM valley preservation
    expect(fetchCalls.some(u => u.includes('open-meteo'))).toBe(false);
    const freezingValley = env.computeSnowFromNationalField(null, 160, null, { cm: 8, refElev: 450, tempC: -2.0, maxStationCm: 10, coverage: 1 });
    expect(freezingValley && freezingValley[3]).toBeGreaterThan(130);

    // GeoSphere 1km Rax lookup + smooth coverage weight + seamless blend with static model
    const geoGroup = await env.fetchGeoSphereSnowForBbox(47.72, 47.76, 15.75, 15.82);
    expect(geoGroup).toBeTruthy();
    const gsHit = env.sampleGeoSphereSpatial(geoGroup, 47.75, 15.80);
    expect(gsHit).toBeTruthy();
    expect(gsHit.cm).toBeGreaterThan(20);
    expect(gsHit.weight).toBeGreaterThan(0);
    expect(env.sampleGeoSphereSpatial(geoGroup, 47.75, 15.99)).toBeNull();
    const blended = env.computeSnowFromNationalField(null, 1600, { cm: 40, weight: 0.5 }, { cm: 10, refElev: 800, tempC: 0, maxStationCm: 10, coverage: 1 });
    expect(blended && blended[3]).toBeGreaterThan(160);

    // Static global PNG exists & data-pixel decoding + smooth alpine DEM scaling + WMS suppression work accurately
    expect(fs.existsSync(path.resolve(__dirname, '../data/snow-global.png'))).toBe(true);
    expect(appJs).toContain('data/snow-global.png');
    expect(appJs).toContain('data/snow-europe.png');
    const pxDecoded = env.decodeStaticSnowPixel(120, 120, 80); // >0 cm snow, below freezing, 2000m refElev
    expect(pxDecoded.cm).toBeGreaterThan(50);
    expect(pxDecoded.refElev).toBe(2000);
    const alpineUp = env.computeSnowFromNationalField(null, 2600, null, { cm: pxDecoded.cm, tempC: pxDecoded.tempC, refElev: 2000, maxStationCm: pxDecoded.cm, coverage: 1 }, 0);
    expect(alpineUp && alpineUp[3]).toBeGreaterThan(170);
    expect(env.computeWmsSuppressionMask(45.0, -110.0)).toBeGreaterThan(0.9); // USA uses NOHRSC WMS
    expect(env.computeWmsSuppressionMask(61.0, 7.0)).toBe(0); // Norway uses unified Data-PNG + DEM (no seNorge WMS)
    expect(env.computeWmsSuppressionMask(28.0, 86.9)).toBe(0); // Himalaya uses global Data-PNG + DEM
    expect(env.computeWmsSuppressionMask(49.15, 20.1)).toBe(0); // High Tatras uses Data-PNG + DEM

    // Pure ocean tile (maxElev <= 0.5) makes zero external national-weather API calls
    const callsBeforeOcean = fetchCalls.length;
    await env.renderSportdexSnowTile({ _detached: false }, { z: 5, x: 10, y: 10 });
    expect(fetchCalls.slice(callsBeforeOcean).some(u => /geosphere|cdc\.dwd|geo\.admin|meteofrance|opendatahub|open-meteo/.test(u))).toBe(false);

    // Seam continuity check: two adjacent z=7 tiles over Alps match continuously across px=255 -> px=0
    const landData = new Uint8ClampedArray(256 * 256 * 4);
    for (let i = 0; i < landData.length; i += 4) {
      landData[i] = 135; landData[i + 1] = 208; landData[i + 2] = 0; landData[i + 3] = 255;
    }
    const landEnv = buildOverlaySandbox(mockFetch, {
      document: {
        createElement: () => ({
          width: 256,
          height: 256,
          _detached: false,
          getContext: () => ({
            drawImage() {},
            getImageData: () => ({ data: landData }),
            createImageData: () => ({ data: new Uint8ClampedArray(256 * 256 * 4) }),
            clearRect() {},
            putImageData() {}
          })
        })
      },
      createImageBitmap: async () => ({ close() {} })
    });
    const makeTileCanvas = () => {
      let ownBuf = new Uint8ClampedArray(256 * 256 * 4);
      return {
        width: 256,
        height: 256,
        _detached: false,
        _getBuf: () => ownBuf,
        getContext: () => ({
          createImageData: () => { ownBuf = new Uint8ClampedArray(256 * 256 * 4); return { data: ownBuf }; },
          clearRect() {},
          putImageData(img) { ownBuf = img.data; }
        })
      };
    };
    const tileL = makeTileCanvas();
    const tileR = makeTileCanvas();
    await Promise.all([
      landEnv.renderSportdexSnowTile(tileL, { z: 7, x: 68, y: 44 }),
      landEnv.renderSportdexSnowTile(tileR, { z: 7, x: 69, y: 44 })
    ]);
    const bufL = tileL._getBuf();
    const bufR = tileR._getBuf();
    let maxBorderDiff = 0;
    for (let py = 0; py < 256; py++) {
      const aL = bufL[(py * 256 + 255) * 4 + 3];
      const aR = bufR[(py * 256 + 0) * 4 + 3];
      const diff = Math.abs(aL - aR);
      if (diff > maxBorderDiff) maxBorderDiff = diff;
    }
    expect(maxBorderDiff).toBeLessThanOrEqual(5);

    // Seamless viewport snow layer renders GeoSphere/DWD/MeteoSwiss canvas + NOAA child WMS and cleans up cleanly
    let paneChild = null;
    let paintedImg = null;
    let noaaAdded = false;
    let noaaRemoved = false;
    const viewportCanvas = {
      width: 0,
      height: 0,
      className: '',
      style: {},
      parentNode: { removeChild(el) { if (paneChild === el) paneChild = null; } },
      getContext: () => ({
        drawImage() {},
        getImageData: () => ({ data: landData }),
        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
        clearRect() {},
        putImageData(img) { paintedImg = img; }
      })
    };
    const fakePane = { appendChild(el) { paneChild = el; } };
    const fakeNoaaInst = {
      addTo() { noaaAdded = true; return this; },
      setOpacity() {},
      setZIndex() {}
    };
    const fakeL = {
      Layer: {
        extend(proto) {
          return function(opts) {
            const inst = Object.create(proto);
            inst.options = { ...(proto.options || {}), ...opts };
            if (typeof inst.initialize === 'function') inst.initialize(opts);
            return inst;
          };
        }
      },
      tileLayer: { wms: () => fakeNoaaInst },
      Util: { setOptions(ctx, o) { ctx.options = { ...(ctx.options || {}), ...o }; } },
      DomUtil: { setPosition(el, pt) { el._pos = pt; }, setTransform(el, off, sc) { el._tr = { off, sc }; } },
      point: (x, y) => ({ x, y, add: (b) => ({ x: x + b.x, y: y + b.y }) })
    };
    const geoBboxMatch = appJs.match(/const GEOSPHERE_SNOWGRID_BBOX = \[[\s\S]*?\];/);
    const noaaBoundsMatch = appJs.match(/const NOAA_NOHRSC_BOUNDS = \[[\s\S]*?\];/);
    const euBboxMatch = appJs.match(/const EUROPE_ICON_EU_BBOX = \[[\s\S]*?\];/);
    const staticCacheMatch = appJs.match(/const SPORTDEX_STATIC_SNOW_CACHE = \{[\s\S]*?\};/);
    const viewportCode = `
      const L = __fakeL;
      const SPORTDEX_DEM_TILE_CACHE = new Map();
      const SPORTDEX_GEOSPHERE_CACHE = new Map();
      let sportdexGeoSphereMetaCache = { ts: 0, timeStr: '', promise: null };
      ${geoBboxMatch[0]}
      ${noaaBoundsMatch[0]}
      ${euBboxMatch[0]}
      ${staticCacheMatch[0]}
      const SPORTDEX_SNOW_TTL_MS = 60 * 60 * 1000;
      ${extractJsFunction(appJs, 'sportdexTileToLon')}
      ${extractJsFunction(appJs, 'sportdexTileToLat')}
      ${extractJsFunction(appJs, 'decodeDemBlobToElevArray')}
      ${extractJsFunction(appJs, 'sportdexFetchWithTimeout')}
      ${extractJsFunction(appJs, 'fetchRawDemTile')}
      ${extractJsFunction(appJs, 'sampleDemElevBilinear')}
      ${extractJsFunction(appJs, 'sportdexSnowBboxesOverlap')}
      ${extractJsFunction(appJs, 'getGeoSphereLatestTimeStr')}
      ${extractJsFunction(appJs, 'buildGeoSphereSpatialGrid')}
      ${extractJsFunction(appJs, 'fetchGeoSphereSnowBlock')}
      ${extractJsFunction(appJs, 'getCachedGeoSphereSnowForBbox')}
      ${extractJsFunction(appJs, 'fetchGeoSphereSnowForBbox')}
      ${extractJsFunction(appJs, 'sampleGeoSphereSpatial')}
      ${extractJsFunction(appJs, 'fetchStaticSnowGrid')}
      ${extractJsFunction(appJs, 'ensureStaticSnowGridsForBbox')}
      ${extractJsFunction(appJs, 'getCachedStaticSnowGrids')}
      ${extractJsFunction(appJs, 'decodeStaticSnowPixel')}
      ${extractJsFunction(appJs, 'sampleStaticSnowLayer')}
      ${extractJsFunction(appJs, 'sampleCombinedStaticSnowField')}
      ${extractJsFunction(appJs, 'computeWmsSuppressionMask')}
      ${extractJsFunction(appJs, 'downscaleSnowSampleWithDem')}
      ${extractJsFunction(appJs, 'snowCmToRgba')}
      ${extractJsFunction(appJs, 'fillImageDataFromVertexGrid')}
      ${extractJsFunction(appJs, 'computeSnowFromNationalField')}
      ${extractJsFunction(appJs, 'createSportdexSnowTileLayer')}
      createSportdexSnowTileLayer();
    `;
    const snowLayer = vm.runInNewContext(viewportCode, {
      __fakeL: fakeL,
      fetch: mockFetch,
      document: { createElement: () => viewportCanvas },
      createImageBitmap: async () => ({ width: 256, height: 256, close() {} }),
      Map, Set, Date, Math, Array, Number, Promise, Error, AbortController, Float32Array, Uint8ClampedArray,
      setTimeout, clearTimeout, encodeURIComponent
    });
    const fakeMap = {
      _zoomAnimated: true,
      getSize: () => ({ x: 800, y: 600 }),
      getZoom: () => 7,
      getCenter: () => ({ lat: 47.6, lng: 13.5 }),
      getPane: () => fakePane,
      containerPointToLayerPoint: (pt) => ({ x: pt.x, y: pt.y, add: (b) => ({ x: pt.x + b.x, y: pt.y + b.y }) }),
      getPixelOrigin: () => ({ x: 17408, y: 11264 }),
      unproject: () => ({ lat: 47.6, lng: 13.5 }),
      getZoomScale: (nz, oz) => Math.pow(2, nz - oz),
      _latLngToNewLayerPoint: () => ({ x: -10, y: -10 }),
      whenReady: (cb) => cb(),
      removeLayer(l) { if (l === fakeNoaaInst) noaaRemoved = true; },
      on() {},
      off() {}
    };
    snowLayer.onAdd(fakeMap);
    expect(paneChild).toBe(viewportCanvas);
    expect(noaaAdded).toBe(true);
    expect(viewportCanvas.style.zIndex).toBe('412');
    for (let wait = 0; wait < 25; wait++) {
      if (paintedImg && paintedImg.data.some((_, i) => i % 4 === 3 && paintedImg.data[i] > 0)) break;
      await new Promise(r => setTimeout(r, 30));
    }
    expect(paintedImg).toBeTruthy();
    expect(paintedImg.data.some((_, i) => i % 4 === 3 && paintedImg.data[i] > 0)).toBe(true);
    snowLayer._onZoom();
    expect(viewportCanvas._tr).toEqual({ off: { x: -10, y: -10 }, sc: 1 });
    snowLayer.onRemove(fakeMap);
    expect(paneChild).toBeNull();
    expect(noaaRemoved).toBe(true);
  });

  it('deduplicates concurrent DEM promises cleanly and falls back to z=12 when z=13/14 returns 404', async () => {
    const requestedUrls = [];
    const fakeData = new Uint8ClampedArray(256 * 256 * 4);
    for (let i = 0; i < fakeData.length; i += 4) {
      fakeData[i] = 135; fakeData[i + 1] = 208; fakeData[i + 2] = 0; fakeData[i + 3] = 255;
    }
    const mockFetch = async (url) => {
      requestedUrls.push(url);
      if (url.includes('/13/')) return { status: 404, ok: false };
      return { status: 200, ok: true, blob: async () => ({}) };
    };
    const fakeCanvas = {
      width: 256,
      height: 256,
      getContext: () => ({ drawImage() {}, getImageData: () => ({ data: fakeData }) })
    };
    const env = buildOverlaySandbox(mockFetch, {
      document: { createElement: () => fakeCanvas },
      createImageBitmap: async () => ({ close() {} })
    });

    const [d1, d2] = await Promise.all([
      env.fetchSportdexDemTile(13, 6084, 3432, 13),
      env.fetchSportdexDemTile(13, 6085, 3432, 13)
    ]);
    expect(d1.demZ).toBe(12);
    expect(d2.demZ).toBe(12);
    expect(d1.elevs instanceof Float32Array).toBe(true);
    expect(Math.round(d1.elevs[0])).toBe(2000);
    expect(requestedUrls.filter(u => u.includes('/12/')).length).toBe(1);
  });

  it('builds non-interactive bulletin polygons across EAWS, SLF CH, Avalanche.org, and Avalanche Canada', async () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const mockFetch = async (url) => {
      if (url === `https://static.avalanche.report/eaws_bulletins/${todayStr}/`) {
        return {
          ok: true,
          text: async () => `<a href="./${todayStr}-AT-07.ratings.json">AT-07</a><a href="./${todayStr}-CH.ratings.json">CH</a>`
        };
      }
      if (url.endsWith(`${todayStr}-AT-07.ratings.json`)) {
        return { ok: true, json: async () => ({ maxDangerRatings: { 'AT-07-01': 3 } }) };
      }
      if (url.endsWith('AT-07_micro-regions.geojson.json')) {
        return {
          ok: true,
          json: async () => ({
            type: 'FeatureCollection',
            features: [{ type: 'Feature', properties: { id: 'AT-07-01' }, geometry: { type: 'Polygon', coordinates: [[[10.5, 47.2], [11.0, 47.2], [11.0, 47.5], [10.5, 47.5], [10.5, 47.2]]] } }]
          })
        };
      }
      if (url === 'https://aws.slf.ch/api/bulletin/caaml/de/geojson') {
        return {
          ok: true,
          json: async () => ({
            type: 'FeatureCollection',
            features: [{
              type: 'Feature',
              geometry: { type: 'Polygon', coordinates: [[[7.5, 46.5], [8.0, 46.5], [8.0, 46.8], [7.5, 46.8], [7.5, 46.5]]] },
              properties: { regions: [{ regionID: 'CH-1111', name: 'Berner Oberland' }], dangerRatings: [{ mainValue: 'moderate' }] }
            }]
          })
        };
      }
      if (url === 'https://api.avalanche.org/v2/public/products/map-layer') {
        return {
          ok: true,
          json: async () => ({
            type: 'FeatureCollection',
            features: [{ type: 'Feature', properties: { name: 'Teton', center: 'BTAC', danger_level: 2 }, geometry: { type: 'Polygon', coordinates: [[[-111, 43], [-110, 43], [-110, 44], [-111, 44], [-111, 43]]] } }]
          })
        };
      }
      if (url === 'https://api.avalanche.ca/forecasts/en/areas?format=geojson') {
        return {
          ok: true,
          json: async () => ({
            type: 'FeatureCollection',
            features: [{ id: 'banff', type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[-116.5, 51.0], [-115.5, 51.0], [-115.5, 51.6], [-116.5, 51.6], [-116.5, 51.0]]] }, properties: {} }]
          })
        };
      }
      if (url === 'https://api.avalanche.ca/forecasts/en/products') {
        return {
          ok: true,
          json: async () => ([{ area: { id: 'banff' }, report: { title: 'Banff', dangerRatings: [{ ratings: { alp: { rating: { value: 'considerable' } } } }] } }])
        };
      }
      return { ok: false };
    };

    const env = buildOverlaySandbox(mockFetch);
    const euGeo = await env.fetchWorldwideAvalancheBulletins({ north: 47.6, south: 46.2, east: 12.0, west: 7.2 });
    expect(euGeo.features.some(f => f.properties.region_code === 'AT-07-01' && f.properties.danger_level === 3)).toBe(true);
    expect(euGeo.features.some(f => f.properties.source === 'SLF Schweiz' && f.properties.danger_level === 2)).toBe(true);

    const naGeo = await env.fetchWorldwideAvalancheBulletins({ north: 52, south: 42, east: -108, west: -120 });
    expect(naGeo.features.some(f => f.properties.region_name === 'Teton' && f.properties.danger_level === 2)).toBe(true);
    expect(naGeo.features.some(f => f.properties.region_name === 'Banff' && f.properties.danger_level === 3)).toBe(true);
    expect(typeof euGeo._sportdexSig).toBe('string');
    expect(euGeo._sportdexSig.length).toBeGreaterThan(0);

    // Zweiter Abruf derselben Region liefert stabile _sportdexSig für Layer-Deduplizierung
    const euGeo2 = await env.fetchWorldwideAvalancheBulletins({ north: 47.6, south: 46.2, east: 12.0, west: 7.2 });
    expect(euGeo2._sportdexSig).toBe(euGeo._sportdexSig);
  });

  it('applies snow/overlay CPU, cache, zoom-range, and 3D optimizations cleanly', async () => {
    const fsMod = await import('node:fs');
    const pathMod = await import('node:path');
    const vmMod = await import('node:vm');
    const src = fsMod.readFileSync(pathMod.join(process.cwd(), 'app.js'), 'utf8');

    const extract = (name) => {
      const m = new RegExp(`(?:async\\s+)?function\\s+${name}\\s*\\(`).exec(src);
      if (!m) throw new Error(`Missing function ${name}`);
      let depth = 0;
      let started = false;
      for (let i = m.index; i < src.length; i++) {
        if (src[i] === '{') { depth++; started = true; }
        else if (src[i] === '}' && started) {
          depth--;
          if (depth === 0) return src.slice(m.index, i + 1);
        }
      }
      throw new Error(`Unclosed function ${name}`);
    };

    // 1. decodeStaticSnowPixel nutzt _powLut & liefert korrekte Schnee-/Temp-Werte
    const ctx1 = { Float32Array, Uint8Array, Math, Number };
    vmMod.runInNewContext(extract('decodeStaticSnowPixel'), ctx1);
    const decoded = ctx1.decodeStaticSnowPixel(128, 130, 128);
    expect(decoded.cm).toBeGreaterThan(0);
    expect(ctx1.decodeStaticSnowPixel._powLut).toBeInstanceOf(Float32Array);
    expect(ctx1.decodeStaticSnowPixel._powLut.length).toBe(256);

    // 2. fillImageDataFromVertexGrid vStep === 1 Fast-Path + Puffer-Wiederverwendung
    let drawnImg = null;
    let createCalls = 0;
    const ctx2 = { Uint8Array, Math, Number };
    vmMod.runInNewContext(extract('fillImageDataFromVertexGrid'), ctx2);
    const mockCanvas = {
      width: 4,
      height: 4,
      getContext: () => ({
        clearRect: () => {},
        createImageData: (w, h) => { createCalls++; return { width: w, height: h, data: new Uint8Array(w * h * 4) }; },
        putImageData: (img) => { drawnImg = img; }
      })
    };
    const rV = new Uint8Array(16).fill(200);
    const gV = new Uint8Array(16).fill(220);
    const bV = new Uint8Array(16).fill(255);
    const aV = new Uint8Array(16).fill(180);
    ctx2.fillImageDataFromVertexGrid(mockCanvas, 4, 4, 1, 4, 4, rV, gV, bV, aV);
    ctx2.fillImageDataFromVertexGrid(mockCanvas, 4, 4, 1, 4, 4, rV, gV, bV, aV);
    expect(drawnImg).toBeTruthy();
    expect(createCalls).toBe(1);
    expect(mockCanvas._sportdexImgData).toBe(drawnImg);
    expect(drawnImg.data[0]).toBe(200);
    expect(drawnImg.data[3]).toBe(180);

    // 3. Strukturelle Verifikation der 2D/3D-Overlay-Optimierungen (3D 64px Snow, minzoom, updateWhenIdle, Sig-Dedup)
    expect(src).toContain("registerCanvasProtocol('sportdex-snow', renderSportdexSnowTile, 64)");
    expect(src).toContain('updateWhenIdle: false');
    expect(src).toMatch(/id:\s*'3d-slope-layer'[\s\S]*?minzoom:\s*10/);
    expect(src).toMatch(/3d-slope-source[\s\S]*?minzoom:\s*11/);
    expect(src).toMatch(/3d-winter-source[\s\S]*?minzoom:\s*7/);
    expect(src).toContain('src._sportdexLastSig === nextSig');
    expect(src).toContain('bulletinLayer._lastSportdexSig === nextSig');
    expect(src).toContain('for (let i = 0; i < uncachedCoords.length; i += 2)');
  });

  it('keeps snow grid build scripts present and GitHub Actions workflow on Node 24 actions', () => {
    expect(fs.existsSync(path.resolve(__dirname, '../scripts/build-snow-grid.mjs'))).toBe(true);
    expect(fs.existsSync(path.resolve(__dirname, '../scripts/build_snow_europe.py'))).toBe(true);
    const euPy = fs.readFileSync(path.resolve(__dirname, '../scripts/build_snow_europe.py'), 'utf-8');
    expect(euPy).toContain('https://opendata.dwd.de/weather/nwp/v1/m/icon-eu/p');
    expect(euPy).toContain('CLAT');
    expect(euPy).toContain('CLON');
    expect(euPy).toContain('cKDTree');
    const wf = fs.readFileSync(path.resolve(__dirname, '../.github/workflows/update-snow-grid.yml'), 'utf-8');
    expect(wf).toContain('actions/checkout@v7');
    expect(wf).toContain('actions/setup-node@v7');
    expect(wf).toContain('actions/setup-python@v7');
    expect(wf).toContain('libaec0');
    expect(wf).toContain('scipy');
  });
});
