import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Map and Color Slider Mobile Improvements', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

  it('Color slider wrapper has no horizontal padding, making it as wide as the climbing grade slider', () => {
    // Desktop check
    expect(css).toMatch(/\.color-slider-wrapper\s*\{[^}]*padding:\s*10px 0 14px 0;/);
    // Mobile check
    expect(css).toMatch(/\.color-slider-wrapper\s*\{[^}]*padding:\s*10px 0 14px 0\s*!important;/);
  });

  it('Mein Gipfelbuch and Heatmap maps are 350px on mobile with a small gap below the popover', () => {
    expect(css).toMatch(/\.peaks-map-container[^{]*#peaks-map[^{]*\{[^}]*height:\s*350px\s*!important/s);
    expect(css).toMatch(/\.heatmap-container[^{]*#heatmap-map[^{]*\{[^}]*height:\s*350px\s*!important/s);
  });

  it('Mein Gipfelbuch and Heatmap layer popovers open downwards instead of to the left on mobile without height clipping', () => {
    expect(css).toMatch(/#peaks-map\s+\.sportdex-map-switcher-popover,\s*#heatmap-map\s+\.sportdex-map-switcher-popover[^{]*\{[^}]*top:\s*calc\(100% \+ 8px\)\s*!important;[^}]*right:\s*0\s*!important;[^}]*left:\s*auto\s*!important;/);
    expect(css).toContain('@keyframes slideDownMapMenu');
    // Ensure max-height does not collapse due to containing block % calculation
    expect(css).not.toMatch(/#peaks-map\s+\.sportdex-map-switcher-popover[^{]*\{[^}]*max-height:\s*min\([^)]*calc\(100%/);
  });

  it('Heatmap and Mein Gipfelbuch retain 3D overlay card and switch arrows on mobile like desktop', () => {
    expect(css).toMatch(/#peaks-map\s+\.sportdex-overlay-card\[data-overlay="3d"\],\s*#peaks-map\s+\.sportdex-card:has\(\.sportdex-thumb-3d\)[^{]*\{[^}]*display:\s*flex\s*!important;/);
    expect(css).toMatch(/#peaks-map\s+\.sportdex-slider-nav-btn,\s*#heatmap-map\s+\.sportdex-slider-nav-btn[^{]*\{[^}]*display:\s*flex\s*!important;/);
    expect(appJs).toContain("addSportdexLayerControl(peaksMapInstance, { supports3D: true, mapContainerId: 'peaks-map'");
  });

  it('Tour detail view keeps 3D card hidden on mobile while showing overlay slider navigation arrows for 5+ overlays', () => {
    expect(css).toMatch(/#detail-modal\s+\.sportdex-slider-nav-btn[^{]*\{[^}]*display:\s*flex\s*!important;/);
    expect(css).toMatch(/\.mobile-tour-active\s+\.sportdex-slider-nav-btn[^{]*\{[^}]*display:\s*flex\s*!important;/);
    expect(css).toMatch(/#detail-modal\s+\.sportdex-overlay-card\[data-overlay="3d"\],[^{]*\{[^}]*display:\s*none\s*!important;/);
  });

  it('Active cards and overlays have non-clipping border and containers have breathing padding', () => {
    // Active card border is part of element geometry, avoiding clipping
    expect(css).toMatch(/\.sportdex-card\.active\s+\.sportdex-thumb-wrap\s*\{[^}]*border:\s*2\.5px solid #0284c7\s*!important;/);
    // Slider container uses vertical-only breathing padding so peeking corners of adjacent cards are clipped cleanly
    expect(css).toMatch(/\.sportdex-slider\s*\{[^}]*padding:\s*5px 0;/);
    expect(css).toMatch(/\.sportdex-slider\s*\{[^}]*margin:\s*-5px 0;/);
    // Base card grid has matching padding and margin
    expect(css).toMatch(/\.sportdex-card-grid\s*\{[^}]*padding:\s*5px 6px;/);
    expect(css).toMatch(/\.sportdex-card-grid\s*\{[^}]*margin:\s*-5px -6px;/);
  });

  it('recenters heatmap when opening Statistics/Touren view while preserving user pan/zoom during active interaction', () => {
    expect(appJs).toContain('let _recenterHeatmapOnNextOpen = false;');
    expect(appJs).toContain('function centerHeatmapToCombinedBounds(mapInst)');
    expect(appJs).toContain('function syncHeatmapViewOnOpen(forceRecenter = false)');
    expect(appJs).toContain("mapInst.on('dragstart zoomstart boxzoomstart'");
    expect(appJs).toContain('activeHeatmapRef._sportdexCombinedBounds = combined;');
    expect(appJs).toContain('activeHeatmapRef._sportdexNeedsInitialCenter = true;');
  });

  it('tints heatmap 2D & 3D direction arrows to a light shade matching each sportart track color', () => {
    expect(appJs).toContain('function getHeatmapSportColor(sportart)');
    expect(appJs).toContain('function getLightTrackArrowColor(trackColor)');
    expect(appJs).toContain("radfahren: '#fb923c'");
    expect(appJs).toContain("'#fb923c': '#fed7aa'");
    expect(appJs).toContain('color: arrowColor');
    expect(appJs).toContain("['coalesce', ['get', 'arrowIcon'], 'direction-arrow']");
  });

  it('renders interactive floating 3D peak markers that adapt height, tilt, and shadow to viewing angle', async () => {
    expect(appJs).toContain('function createCompactPeakPinHtml()');
    expect(appJs).toContain('function buildPeakPopupHtml(peak, altDisplay)');
    expect(appJs).toContain('function compute3DPeakPerspectiveState(');
    expect(appJs).toContain('function update3DPeakMarkers(map3d, peaksData)');
    expect(css).toContain('.peak-3d-marker-root');
    expect(css).toContain('.peak-3d-float-stage');
    expect(css).toContain('.peak-map-popup.peak-3d-popup .maplibregl-popup-content');

    // Verify viewing-angle calculation mathematically (higher pitch -> higher hoverPx & stronger tiltX)
    const vm = await import('vm');
    const fnMatch = appJs.match(/function compute3DPeakPerspectiveState[\s\S]*?\n\}/);
    expect(fnMatch).toBeTruthy();
    const ctx = { Math, Number };
    vm.runInNewContext(`${fnMatch[0]}; this.fn = compute3DPeakPerspectiveState;`, ctx);
    const topDown = ctx.fn(0, 0, 11);
    const tilted = ctx.fn(50, 90, 12);
    expect(tilted.hoverPx).toBeGreaterThan(topDown.hoverPx);
    expect(tilted.tiltX).toBeGreaterThan(topDown.tiltX);
    expect(tilted.shadowX).not.toBe(topDown.shadowX);
  });
});
