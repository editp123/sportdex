import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Android WebAPK & iOS PWA Optimization', () => {
  const rootDir = path.resolve(__dirname, '..');
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8');
  const styleCss = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf-8');
  const appJs = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf-8');
  const manifestRaw = fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf-8');
  const swJs = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf-8');
  const manifest = JSON.parse(manifestRaw);

  describe('1. manifest.json configuration', () => {
    it('configures standalone display and colors properly', () => {
      expect(manifest.name).toBe('SportDex – Kletter- & Touren-Tagebuch');
      expect(manifest.short_name).toBe('SportDex');
      expect(['fullscreen', 'standalone']).toContain(manifest.display);
      expect(manifest.background_color).toBe('#0f172a');
      expect(manifest.theme_color).toBe('#0f172a');
      expect(manifest.start_url).toBe('./');
      // No rigid portrait-primary lock to allow landscape mode
      expect(manifest.orientation).not.toBe('portrait-primary');
    });

    it('separates any and maskable icons for Android and iOS', () => {
      const anyIcons = manifest.icons.filter(i => i.purpose === 'any' || !i.purpose);
      const maskableIcons = manifest.icons.filter(i => i.purpose === 'maskable');

      expect(anyIcons.length).toBeGreaterThanOrEqual(2);
      expect(maskableIcons.length).toBeGreaterThanOrEqual(1);

      expect(manifest.icons.some(i => i.src === 'icon-192.png' && i.sizes === '192x192' && i.purpose === 'any')).toBe(true);
      expect(manifest.icons.some(i => i.src === 'icon-512.png' && i.sizes === '512x512' && i.purpose === 'any')).toBe(true);
      expect(manifest.icons.some(i => i.src === 'icon-512-maskable.png' && i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);
    });

    it('ensures all icon assets exist as valid files on disk', () => {
      const icons = [
        'apple-touch-icon.png',
        'icon-192.png',
        'icon-512.png',
        'icon-512-maskable.png',
        'favicon.ico',
        'favicon-32x32.png',
        'favicon-16x16.png'
      ];
      for (const icon of icons) {
        const filePath = path.join(rootDir, icon);
        expect(fs.existsSync(filePath), `Icon ${icon} exists`).toBe(true);
        expect(fs.statSync(filePath).size).toBeGreaterThan(100);
      }
    });
  });

  describe('2. index.html PWA, Viewport & GPX Input', () => {
    it('configures mobile viewport and removed user-scalable=no', () => {
      expect(indexHtml).toContain('viewport-fit=cover');
      expect(indexHtml).not.toMatch(/<meta\s+name="viewport"[^>]*user-scalable=no/);
    });

    it('links the manifest and contains Apple & Android web app meta tags', () => {
      expect(indexHtml).toMatch(/<link\s+rel="manifest"\s+href="manifest\.json"/);
      expect(indexHtml).toContain('<meta name="mobile-web-app-capable" content="yes">');
      expect(indexHtml).toContain('<meta name="apple-mobile-web-app-capable" content="yes">');
      expect(indexHtml).toContain('<meta name="apple-mobile-web-app-status-bar-style" content="default">');
      expect(indexHtml).toContain('<meta name="apple-mobile-web-app-title" content="SportDex">');
    });

    it('allows diverse GPX MIME types for reliable Android file selection', () => {
      expect(indexHtml).toMatch(/id="gpx-file-input"[^>]*accept="\.gpx,application\/gpx\+xml,application\/xml,text\/xml,application\/octet-stream"/);
    });

    it('includes PWA installation button in settings', () => {
      expect(indexHtml).toContain('id="btn-install-pwa"');
      expect(indexHtml).toContain('onclick="triggerPwaInstall()"');
    });
  });

  describe('3. Service Worker sw.js', () => {
    it('caches app shell and all icons', () => {
      expect(swJs).toContain('const APP_SHELL = [');
      expect(swJs).toContain("'grades.js'");
      expect(swJs).toContain("'manifest.json'");
      expect(swJs).toContain("'icon-192.png'");
      expect(swJs).toContain("'icon-512.png'");
      expect(swJs).toContain("'icon-512-maskable.png'");
    });

    it('handles install, activate and fetch caching strategies', () => {
      expect(swJs).toContain("addEventListener('install'");
      expect(swJs).toContain("addEventListener('activate'");
      expect(swJs).toContain("addEventListener('fetch'");
    });
  });

  describe('4. app.js Android History & PWA Lifecycle', () => {
    it('implements pushModalHistory and popstate handler for back navigation', () => {
      expect(appJs).toContain('function pushModalHistory(tag)');
      expect(appJs).toContain('window.addEventListener("popstate"');
      expect(appJs).toContain('detail-modal');
      expect(appJs).toContain('climb-manual-modal');
      expect(appJs).toContain('tour-manual-modal');
      expect(appJs).toContain('gpx-modal');
      expect(appJs).toContain('climb-filter-modal');
      expect(appJs).toContain('tour-filter-modal');
      expect(appJs).toContain('gpx-fix-modal');
      expect(appJs).toContain('avatar-crop-modal');
      expect(appJs).toContain('closeMobileSettingsDetail');
    });

    it('registers service worker and storage persistence in DOMContentLoaded', () => {
      expect(appJs).toContain("navigator.serviceWorker.register('./sw.js')");
      expect(appJs).toContain("navigator.storage.persist");
    });

    it('handles beforeinstallprompt and triggerPwaInstall for Android', () => {
      expect(appJs).toContain('beforeinstallprompt');
      expect(appJs).toContain('function triggerPwaInstall');
    });

    it('handles visibilitychange to resume sync when app is resumed', () => {
      expect(appJs).toContain('document.addEventListener("visibilitychange"');
    });

    it('dynamically adapts theme-color meta tag on theme switches', () => {
      expect(appJs).toMatch(/meta.*theme-color/);
      expect(appJs).toContain('#f0f4f8');
      expect(appJs).toContain('#0f172a');
    });

    it('prevents auth prompt popup when offline during startup', () => {
      expect(appJs).toMatch(/!isOfflineMode\s*&&\s*navigator\.onLine/);
    });

    it('ensures touchmove does not block swiping in Statistiken, Jahresrückblick and Einstellungen', () => {
      expect(appJs).toMatch(/\['statistiken',\s*'jahresrueckblick',\s*'einstellungen'\]\.includes\(activeTab\)/);
    });
  });

  describe('5. style.css Mobile Optimizations', () => {
    it('removes blocking @import from style.css', () => {
      expect(styleCss).not.toContain('@import url(');
    });

    it('prevents pull-to-refresh reload and rubber-band selection while keeping inputs selectable', () => {
      expect(styleCss).toMatch(/input,\s*textarea,\s*\.detail-remark-text\s*\{[^}]*user-select:\s*text;/);
    });

    it('guarantees free vertical swiping and scrolling in Statistiken, Jahresrückblick and Einstellungen', () => {
      expect(styleCss).toMatch(/body\[data-active-tab="statistiken"\][^{]*\{[^}]*overflow-y:\s*auto\s*!important;/);
      expect(styleCss).toMatch(/body\[data-active-tab="statistiken"\][^{]*\{[^}]*touch-action:\s*pan-y/);
      expect(styleCss).toMatch(/#tab-statistiken\s+canvas[^{]*\{[^}]*touch-action:\s*pan-y\s*!important;/);
    });

    it('places mobile headers safely below status bar on iPad & standalone home screen mode', () => {
      expect(styleCss).toMatch(/body\.is-ipad-screen[^{]*\.main-layout[^{]*\{[^}]*padding-top:\s*max\((44|50|52)px/);
      expect(styleCss).toMatch(/body\.is-ipad-screen\.protocol-locked-layout\s+\.main-layout[^{]*\{[^}]*padding:\s*max\((44|50|52)px/);
      expect(styleCss).toMatch(/body\.is-ipad-screen\s+\.mobile-stats-header,\s*body\.is-ipad-screen\s+\.mobile-review-header[^{]*\{[^}]*position:\s*relative\s*!important;[^}]*top:\s*0\s*!important;/);
      expect(styleCss).toMatch(/body\.is-ipad-screen\s+#detail-modal\s+\.modal-header[^{]*\{[^}]*padding-top:\s*max\((38|40)px/);
      expect(styleCss).toMatch(/body\.is-ipad-screen\s+#climb-manual-modal\s+\.modal-header[^{]*\{[^}]*padding-top:\s*max\((38|40)px/);
    });

    it('keeps Samsung and default smartphones compact at top', () => {
      expect(styleCss).toMatch(/\.main-layout\s*\{[^}]*padding:\s*calc\(8px/);
      expect(styleCss).toMatch(/body\.protocol-locked-layout\s+\.main-layout[^{]*\{[^}]*padding:\s*calc\(8px/);
    });

    it('ensures bottom nav bar docks to viewport bottom and does not float on iOS/iPad', () => {
      expect(styleCss).toMatch(/body\.is-mobile-screen\.protocol-locked-layout[^{]*\{[^}]*position:\s*relative\s*!important;/);
      expect(styleCss).toMatch(/\.mobile-bottom-nav\s*\{[^}]*position:\s*fixed\s*!important;\s*bottom:\s*0\s*!important;/);
      expect(styleCss).toMatch(/#tab-einstellungen[^{]*\{[^}]*min-height:\s*calc\(100%/);
    });
  });
});
