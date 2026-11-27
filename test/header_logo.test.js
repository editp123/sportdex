import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Header Logo & Brand Styling', () => {
  const rootDir = path.resolve(__dirname, '..');
  const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8');
  const styleCss = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf-8');

  it('renders the new logo image and removed the SPORTDEX text to the right', () => {
    // Logo image is rendered
    expect(indexHtml).toMatch(/<div\s+class="header-logo"[^>]*>\s*<img\s+src="sportdex-logo\.png"/);
    // Header title group / SPORTDEX text has been removed from header-brand
    expect(indexHtml).not.toContain('<span class="header-title">SPORTDEX</span>');
    expect(indexHtml).not.toMatch(/<div\s+class="header-title-group">\s*<span\s+class="header-title">SPORTDEX<\/span>\s*<\/div>/);
  });

  it('verifies the logo image file exists', () => {
    const logoPngPath = path.join(rootDir, 'sportdex-logo.png');
    expect(fs.existsSync(logoPngPath)).toBe(true);
    const stats = fs.statSync(logoPngPath);
    expect(stats.size).toBeGreaterThan(1000);
  });

  it('ensures the logo is not in a box (border, background, box-shadow removed) and sized compactly in the header', () => {
    expect(styleCss).toMatch(/\.header-logo\s*\{[^}]*background:\s*none;/);
    expect(styleCss).toMatch(/\.header-logo\s*\{[^}]*border:\s*none;/);
    expect(styleCss).toMatch(/\.header-logo\s*\{[^}]*box-shadow:\s*none;/);
    expect(styleCss).toMatch(/\.header-logo\s*\{[^}]*border-radius:\s*0;/);
    expect(styleCss).toMatch(/\.header-logo\s*\{[^}]*height:\s*30px;/);
    expect(styleCss).toMatch(/\.header-logo-img\s*\{[^}]*max-height:\s*30px;/);
  });

  it('configures the logo as browser favicon and symbol in index.html and provides favicon assets', () => {
    // Favicon links in index.html head
    expect(indexHtml).toMatch(/<link\s+rel="icon"\s+type="image\/png"[^>]*href="sportdex-logo\.png"/);
    expect(indexHtml).toMatch(/<link\s+rel="icon"[^>]*href="favicon-32x32\.png"/);
    expect(indexHtml).toMatch(/<link\s+rel="shortcut icon"[^>]*href="favicon\.ico"/);
    expect(indexHtml).toMatch(/<link\s+rel="apple-touch-icon"[^>]*href="apple-touch-icon\.png"/);

    // Verify generated favicon files exist on disk
    expect(fs.existsSync(path.join(rootDir, 'favicon.ico'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'favicon-32x32.png'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'favicon-16x16.png'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'apple-touch-icon.png'))).toBe(true);
  });

  it('matches the header background and border with the requested navy blue (#1e3a5f in both dark and light version)', () => {
    expect(styleCss).toMatch(/\.header\s*\{[^}]*background:\s*#1e3a5f\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.header\s*\{[^}]*background:\s*#1e3a5f\s*!important;/);
    expect(styleCss).not.toMatch(/\.header\s*\{[^}]*linear-gradient\(135deg,\s*#0284c7/);
    expect(indexHtml).toContain('<meta name="theme-color" content="#1e3a5f">');
  });

  it('uses a consistent blue (#0ea5e9) in dark and light mode, and active blue dropdown items in light mode', () => {
    // Variable definition in :root (dark mode) and body.light-theme
    expect(styleCss).toMatch(/--hover-baby-blue:\s*#0ea5e9;/);
    expect(styleCss).toMatch(/body\.light-theme\s*\{[^}]*--hover-baby-blue:\s*#0ea5e9;/);
    // In light mode, active dropdown menu items use the restored blue highlight
    expect(styleCss).toMatch(/body\.light-theme\s+\.header-dropdown-item\.active\s*\{[^}]*background:\s*#e0f2fe\s*!important;/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.header-dropdown-item\.active\s*\{[^}]*color:\s*#0284c7\s*!important;/);
    // Ensure header-nav-btn hover does not use the high-contrast #38bdf8 anymore
    expect(styleCss).not.toMatch(/\.header-nav-btn:hover\s*\{[^}]*color:\s*#38bdf8/);
    expect(styleCss).not.toMatch(/body\.light-theme\s+\.header-nav-btn:hover\s*\{[^}]*color:\s*#38bdf8/);
  });
});
