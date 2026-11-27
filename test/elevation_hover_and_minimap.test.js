import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

describe('Elevation Chart Hover & Preview Mini-Map Tests', () => {
  let ctx;
  const mockElements = {
    'elevation-hover-info': { textContent: '', classList: { add: () => {}, remove: () => {} } },
    'mobile-elevation-subtext': { textContent: '', classList: { add: () => {}, remove: () => {} } }
  };

  beforeAll(() => {
    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    ctx = {
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      L: {
        divIcon: () => ({}),
        latLngBounds: () => ({ isValid: () => true, pad: () => ({}) }),
        circleMarker: (coords, opts) => ({
          addTo: function() { return this; },
          setLatLng: function() { return this; },
          bringToFront: function() {}
        }),
        polyline: () => ({
          addTo: function() { return this; },
          getBounds: () => ({ isValid: () => true, pad: () => ({}) })
        }),
        map: () => ({
          fitBounds: () => {},
          invalidateSize: () => {},
          setView: () => {},
          remove: () => {},
          hasLayer: () => false,
          addLayer: () => {},
          removeLayer: () => {}
        }),
        tileLayer: (url, opts) => ({
          url,
          opts,
          on: () => {},
          addTo: function() { return this; }
        }),
        Layer: { extend: () => function(){} },
        TileLayer: function(){}
      },
      Chart: function ChartConstructor(canvasCtx, config) {
        this.ctx = canvasCtx;
        this.config = config;
        this.destroy = () => {};
        this.draw = () => {};
        this.update = () => {};
        this.getDatasetMeta = () => ({
          data: [{ x: 10, y: 50 }, { x: 50, y: 100 }, { x: 90, y: 80 }]
        });
        this.getElementsAtEventForMode = () => [];
      },
      window: {
        innerWidth: 1024,
        devicePixelRatio: 1,
        addEventListener: () => {},
        location: { search: '' }
      },
      document: {
        addEventListener: () => {},
        getElementById: (id) => {
          if (mockElements[id]) return mockElements[id];
          if (id === 'elevation-chart') {
            return {
              getContext: () => ({
                createLinearGradient: () => ({ addColorStop: () => {} }),
                save: () => {},
                restore: () => {},
                beginPath: () => {},
                moveTo: () => {},
                lineTo: () => {},
                stroke: () => {},
                arc: () => {},
                fill: () => {},
                setLineDash: () => {}
              }),
              getBoundingClientRect: () => ({ left: 0, top: 0, width: 300, height: 150 }),
              addEventListener: () => {}
            };
          }
          if (id.startsWith('card-mini-map-') || id.startsWith('friend-mini-map-')) {
            return { clientWidth: 92, clientHeight: 82 };
          }
          return null;
        },
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: () => ({ style: {} }),
        body: { appendChild: () => {}, removeChild: () => {}, classList: { add: () => {}, remove: () => {}, contains: () => false } },
        documentElement: { classList: { add: () => {}, remove: () => {}, contains: () => false } }
      },
      console: console,
      setTimeout: (fn) => setTimeout(fn, 0),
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
    ctx.Chart.defaults = {};
    ctx.window.document = ctx.document;
    ctx.window.localStorage = ctx.localStorage;
    vm.createContext(ctx);
    vm.runInContext(appCode, ctx);
  });

  it('initMiniMapForTour initializes with World_Shaded_Relief and parallel subdomains', () => {
    expect(typeof ctx.initMiniMapForTour).toBe('function');
    const dummyTrack = [[47.1, 11.2], [47.2, 11.3], [47.3, 11.4]];

    let capturedUrl = '';
    let capturedOpts = null;
    const origTileLayer = ctx.L.tileLayer;
    ctx.L.tileLayer = (url, opts) => {
      capturedUrl = url;
      capturedOpts = opts;
      return origTileLayer(url, opts);
    };

    ctx.initMiniMapForTour('test-tour-1', dummyTrack, 'card-mini-map-');

    expect(capturedUrl).toContain('World_Shaded_Relief');
    expect(capturedOpts.subdomains).toEqual(['server', 'services']);
  });

  it('initElevationProfile initializes Chart without ReferenceError and handles hover', () => {
    expect(typeof ctx.initElevationProfile).toBe('function');

    const sampleProfile = [
      { dist: 0.0, ele: 800, lat: 47.1, lon: 11.2 },
      { dist: 1.5, ele: 1200, lat: 47.2, lon: 11.3 },
      { dist: 3.0, ele: 1500, lat: 47.3, lon: 11.4 }
    ];

    expect(() => {
      ctx.initElevationProfile(sampleProfile, 'wandern', [[47.1, 11.2], [47.2, 11.3], [47.3, 11.4]]);
    }).not.toThrow();

    const chart = vm.runInContext('elevationChartInstance', ctx);
    expect(chart).toBeDefined();
    expect(chart.config.plugins.length).toBeGreaterThan(0);

    // Verify pointHoverRadius: 0 on datasets to prevent stuck native dots on mobile
    chart.config.data.datasets.forEach(ds => {
      expect(ds.pointHoverRadius).toBe(0);
    });

    // Test onHover callback doesn't throw ReferenceError
    const onHover = chart.config.options.onHover;
    expect(typeof onHover).toBe('function');
    expect(() => {
      onHover({}, [{ index: 1 }]);
    }).not.toThrow();

    // Verify hover marker was created or updated on map
    const hoverInfoEl = ctx.document.getElementById('elevation-hover-info');
    expect(hoverInfoEl.textContent).toContain('1200m');
  });

  it('initElevationProfile gracefully handles profiles with undefined lat/lon by using fallbackLatLngs', () => {
    const compactProfile = [
      { dist: 0.0, ele: 800 },
      { dist: 1.5, ele: 1200 },
      { dist: 3.0, ele: 1500 }
    ];

    expect(() => {
      ctx.initElevationProfile(compactProfile, 'wandern', [[47.1, 11.2], [47.2, 11.3], [47.3, 11.4]]);
    }).not.toThrow();

    const chart = vm.runInContext('elevationChartInstance', ctx);
    const onHover = chart.config.options.onHover;
    expect(() => {
      onHover({}, [{ index: 0 }]);
    }).not.toThrow();

    const hoverInfoEl = ctx.document.getElementById('elevation-hover-info');
    expect(hoverInfoEl.textContent).toContain('800m');
  });

  it('mobile elevation profile hides Y-axis ticks and uses thinner lines for speed and pulse', () => {
    ctx.window.innerWidth = 390;
    ctx.document.body.classList.contains = (c) => c === 'is-mobile-screen';

    const sampleProfileWithMetrics = [
      { dist: 0.0, ele: 800, speed: 12.5, hr: 135, lat: 47.1, lon: 11.2 },
      { dist: 1.5, ele: 1200, speed: 10.2, hr: 155, lat: 47.2, lon: 11.3 },
      { dist: 3.0, ele: 1500, speed: 14.1, hr: 168, lat: 47.3, lon: 11.4 }
    ];

    ctx.initElevationProfile(sampleProfileWithMetrics, 'radfahren', [[47.1, 11.2], [47.2, 11.3], [47.3, 11.4]]);

    const chart = vm.runInContext('elevationChartInstance', ctx);
    expect(chart).toBeDefined();

    // Verify Y-axis is completely hidden on mobile for horizontal centering
    expect(chart.config.options.scales.y.display).toBe(false);
    expect(chart.config.options.scales.y.ticks.display).toBe(false);
    if (chart.config.options.scales.y1) {
      expect(chart.config.options.scales.y1.display).toBe(false);
      expect(chart.config.options.scales.y1.ticks.display).toBe(false);
    }
    if (chart.config.options.scales.y2) {
      expect(chart.config.options.scales.y2.display).toBe(false);
      expect(chart.config.options.scales.y2.ticks.display).toBe(false);
    }

    // Verify symmetrical horizontal padding for centering
    expect(chart.config.options.layout.padding.left).toBe(8);
    expect(chart.config.options.layout.padding.right).toBe(8);

    // Verify speed & pulse lines are thinner on mobile
    const speedDs = chart.config.data.datasets.find(ds => ds.label && ds.label.includes('Tempo'));
    const pulseDs = chart.config.data.datasets.find(ds => ds.label && ds.label.includes('Puls'));

    expect(speedDs).toBeDefined();
    expect(speedDs.borderWidth).toBeLessThanOrEqual(1.3);

    expect(pulseDs).toBeDefined();
    expect(pulseDs.borderWidth).toBeLessThanOrEqual(1.5);
  });
});
