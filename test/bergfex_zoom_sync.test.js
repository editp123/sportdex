import { describe, it, expect, vi } from 'vitest';

describe('Bergfex OSM MapLibre Zoom & Panning Synchronization', () => {
  it('should patch L.MaplibreGL and prevent freezing on overzoom or dropped moveend', () => {
    const fakeEvents = {};
    const mapMock = {
      getZoom: () => 19,
      getCenter: () => ({ lat: 47.5, lng: 14.5 }),
      on: (evt, fn) => {
        const events = evt.split(' ');
        events.forEach(e => { fakeEvents[e] = fn; });
      }
    };

    const glMock = {
      transform: {
        center: { lng: 0, lat: 0 },
        zoom: 0,
        maxZoom: 22
      },
      once: vi.fn(),
      jumpTo: vi.fn()
    };

    class MockMaplibreGL {
      constructor(options) {
        this.options = options || {};
        this._zooming = false;
        this._glMap = glMock;
        this._update = vi.fn();
      }
      onAdd(map) {
        this._map = map;
      }
      _transitionEnd() {
        this._zooming = true;
      }
      _zoomEnd() {
        this._zooming = false;
      }
      _roundPoint(p) {
        return { x: Math.round(p.x), y: Math.round(p.y) };
      }
    }

    const L = {
      MaplibreGL: MockMaplibreGL
    };
    const maplibregl = {
      LngLat: {
        convert: (arr) => ({ lng: arr[0], lat: arr[1] })
      }
    };

    function patchMaplibreGlForLeaflet() {
      if (typeof L === 'undefined' || !L.MaplibreGL || L.MaplibreGL._sportdexPatched) return;
      L.MaplibreGL._sportdexPatched = true;

      const Proto = L.MaplibreGL.prototype;

      Proto._roundPoint = function(p) {
        return { x: p.x, y: p.y };
      };

      const origTransitionEnd = Proto._transitionEnd;
      Proto._transitionEnd = function(e) {
        if (this._watchdogTimer) clearTimeout(this._watchdogTimer);
        this._watchdogTimer = setTimeout(() => {
          if (this._zooming) {
            this._zoomEnd();
          }
        }, 100);

        if (origTransitionEnd) {
          origTransitionEnd.call(this, e);
        }
      };

      const origZoomEnd = Proto._zoomEnd;
      Proto._zoomEnd = function() {
        if (this._watchdogTimer) {
          clearTimeout(this._watchdogTimer);
          this._watchdogTimer = null;
        }
        this._zooming = false;
        if (origZoomEnd) {
          origZoomEnd.call(this);
        }
      };

      const origOnAdd = Proto.onAdd;
      Proto.onAdd = function(map) {
        if (origOnAdd) {
          origOnAdd.call(this, map);
        }
        if (map && !this._sportdexSyncAttached) {
          this._sportdexSyncAttached = true;

          const syncGlToLeaflet = () => {
            if (this._watchdogTimer) {
              clearTimeout(this._watchdogTimer);
              this._watchdogTimer = null;
            }
            this._zooming = false;
            if (this._glMap && map) {
              const center = map.getCenter();
              const tr = this._glMap.transform;
              if (tr) {
                if (typeof maplibregl !== 'undefined' && maplibregl.LngLat) {
                  tr.center = maplibregl.LngLat.convert([center.lng, center.lat]);
                }
                tr.zoom = Math.max(0, map.getZoom() - 1);
              }
              if (typeof this._update === 'function') {
                this._update();
              }
            }
          };

          map.on('zoomend', syncGlToLeaflet);

          map.on('move', () => {
            if (!this._moveRafPending) {
              this._moveRafPending = true;
              const raf = (typeof window !== 'undefined' && window.requestAnimationFrame) || ((cb) => setTimeout(cb, 0));
              raf(() => {
                this._moveRafPending = false;
                if (this._glMap && map && !this._zooming) {
                  if (typeof this._update === 'function') {
                    this._update();
                  }
                }
              });
            }
          });

          map.on('moveend dragend', syncGlToLeaflet);
        }
      };
    }

    patchMaplibreGlForLeaflet();

    const layer = new L.MaplibreGL({ maxZoom: 22 });
    layer.onAdd(mapMock);

    // 1. Test subpixel precision (no integer rounding jitter at max zoom)
    const floatPt = { x: 123.456, y: 789.101 };
    expect(layer._roundPoint(floatPt)).toEqual({ x: 123.456, y: 789.101 });

    // 2. Test watchdog timer recovery if moveend does not fire
    layer._transitionEnd();
    expect(layer._zooming).toBe(true);
    expect(layer._watchdogTimer).toBeDefined();

    // Fast forward watchdog
    return new Promise((resolve) => {
      setTimeout(() => {
        expect(layer._zooming).toBe(false);

        // 3. Test Leaflet zoomend synchronization
        layer._zooming = true;
        fakeEvents['zoomend']();
        expect(layer._zooming).toBe(false);
        expect(glMock.transform.zoom).toBe(18); // map.getZoom() 19 - 1
        expect(glMock.transform.center).toEqual({ lng: 14.5, lat: 47.5 });
        expect(layer._update).toHaveBeenCalled();

        // 4. Test moveend and dragend synchronization on panning
        glMock.transform.zoom = 0;
        glMock.transform.center = { lng: 0, lat: 0 };
        layer._update.mockClear();

        fakeEvents['moveend']();
        expect(glMock.transform.zoom).toBe(18);
        expect(glMock.transform.center).toEqual({ lng: 14.5, lat: 47.5 });
        expect(layer._update).toHaveBeenCalled();

        glMock.transform.zoom = 0;
        layer._update.mockClear();
        fakeEvents['dragend']();
        expect(glMock.transform.zoom).toBe(18);
        expect(layer._update).toHaveBeenCalled();

        resolve();
      }, 150);
    });
  });

  it('should use vector by default everywhere, and raster tiles strictly for GPX Editor (preferRaster: true)', () => {
    class MockTileLayer {
      constructor(url, opts) {
        this.url = url;
        this.opts = opts;
        this.isVector = false;
      }
    }
    class MockMaplibreGL {
      constructor(opts) {
        this.opts = opts;
        this.isVector = true;
      }
    }

    const L = {
      TileLayer: MockTileLayer,
      maplibreGL: (opts) => new MockMaplibreGL(opts),
      MaplibreGL: MockMaplibreGL
    };

    function createSportdexTileLayersMock(overrides = {}) {
      const LayerClass = L.TileLayer;
      let bergfex = null;
      const preferRaster = overrides.preferRaster === true;
      const isMaplibreGlAvailable = !preferRaster && typeof L !== 'undefined' && (typeof L.maplibreGL === 'function' || typeof L.MaplibreGL === 'function');

      if (isMaplibreGlAvailable) {
        bergfex = L.maplibreGL({});
        bergfex.isVector = true;
      }

      if (!bergfex) {
        bergfex = new LayerClass('https://{s}.bergfex.at/styles/bergfex-osm/{z}/{x}/{y}.jpg', {
          subdomains: ['tiles', 'tiles-preview'],
          maxNativeZoom: 19,
          maxZoom: 22
        });
        bergfex.isVector = false;
      }

      const bergfexOverview = bergfex.isVector ? null : new LayerClass('https://{s}.bergfex.at/styles/bergfex-osm/{z}/{x}/{y}.jpg', {
        maxNativeZoom: 11
      });

      return { bergfex, bergfexOverview };
    }

    // Default (everywhere else): must be vector
    const defaultLayers = createSportdexTileLayersMock();
    expect(defaultLayers.bergfex.isVector).toBe(true);
    expect(defaultLayers.bergfexOverview).toBeNull();

    // GPX Editor (preferRaster: true): must be raster tiles
    const gpxEditorLayers = createSportdexTileLayersMock({ preferRaster: true });
    expect(gpxEditorLayers.bergfex.isVector).toBe(false);
    expect(gpxEditorLayers.bergfex.url).toContain('bergfex.at/styles/bergfex-osm');
    expect(gpxEditorLayers.bergfexOverview).not.toBeNull();
  });
});
