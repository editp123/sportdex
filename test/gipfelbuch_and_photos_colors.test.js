import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Mein Gipfelbuch & Fotos verwalten Theme Colors (Light & Dark)', () => {
  const rootDir = path.resolve(__dirname, '..');
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8');
  const styleCss = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf-8');
  const appJs = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf-8');

  it('configures Gipfelbuch peak map icons (.compact-peak-circle, .bergfex-cluster-pin) for dark and light mode', () => {
    // New Sportdex blue (#0ea5e9) background with white mountain icon & cluster text in both modes
    expect(styleCss).toMatch(/\.compact-peak-circle\s*\{[^}]*background:\s*var\(--hover-baby-blue,\s*#0ea5e9\);/);
    expect(styleCss).toMatch(/\.compact-peak-circle\s*\{[^}]*color:\s*#ffffff;/);
    expect(styleCss).toMatch(/\.bergfex-cluster-pin\s*\{[^}]*background:\s*var\(--hover-baby-blue,\s*#0ea5e9\);/);
    expect(styleCss).toMatch(/\.bergfex-cluster-pin\s*\{[^}]*color:\s*#ffffff;/);

    // Light mode uses var(--hover-baby-blue, #0ea5e9) with crisp white icon/text
    expect(styleCss).toMatch(/body\.light-theme\s+\.compact-peak-circle\s*\{[^}]*background:\s*var\(--hover-baby-blue,\s*#0ea5e9\)\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.compact-peak-circle\s*\{[^}]*color:\s*#ffffff\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.bergfex-cluster-pin\s*\{[^}]*background:\s*var\(--hover-baby-blue,\s*#0ea5e9\)\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.bergfex-cluster-pin\s*\{[^}]*color:\s*#ffffff\s*!important;/);

    // app.js uses currentColor for the peak icon SVG stroke
    expect(appJs).toMatch(/compact-peak-circle[\s\S]*?<svg[^>]*stroke="currentColor"/);
  });

  it('configures Fotos verwalten (.image-upload-wrapper) icons and hover colors for dark and light mode', () => {
    // Restored original CSS rules for .image-upload-wrapper icon using var(--accent-blue)
    expect(styleCss).toMatch(/\.image-upload-wrapper\s+i,[^}]*color:\s*var\(--accent-blue,\s*#38bdf8\)\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.image-upload-wrapper\s+i,[^}]*color:\s*var\(--accent-blue,\s*#38bdf8\)\s*!important;/);

    // Hover border and background
    expect(styleCss).toMatch(/\.image-upload-wrapper:hover\s*\{[^}]*border-color:\s*var\(--accent-blue,\s*#38bdf8\)\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.image-upload-wrapper:hover\s*\{[^}]*border-color:\s*var\(--accent-blue,\s*#38bdf8\)\s*!important;/);

    // Inline styles in index.html and app.js use var(--accent-blue)
    expect(indexHtml).toMatch(/data-lucide="image-plus"\s+style="[^"]*color:\s*var\(--accent-blue\);/);
    expect(appJs).toMatch(/data-lucide="image-plus"\s+style="[^"]*color:\s*var\(--accent-blue\);/);
  });

  it('configures photo manager card and title badge hover/active colors for dark and light mode', () => {
    // Dark mode
    expect(styleCss).toMatch(/\.photo-manager-card:hover\s*\{[^}]*border-color:\s*var\(--hover-baby-blue,\s*#0ea5e9\);/);
    expect(styleCss).toMatch(/\.photo-title-badge\s*\{[^}]*background:\s*var\(--hover-baby-blue,\s*#0ea5e9\);/);

    // Light mode
    expect(styleCss).toMatch(/body\.light-theme\s+\.photo-manager-card:hover\s*\{[^}]*border-color:\s*var\(--hover-baby-blue,\s*#0ea5e9\)\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.photo-title-badge\s*\{[^}]*background:\s*var\(--hover-baby-blue,\s*#0ea5e9\)\s*!important;/);
  });
});
