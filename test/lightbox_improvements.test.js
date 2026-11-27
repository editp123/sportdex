import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Lightbox Mobile and Desktop Improvements', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

  it('Desktop navigation arrows have no visible background box or border', () => {
    // Desktop .lightbox-nav-btn should be transparent and borderless
    expect(css).toMatch(/\.lightbox-nav-btn\s*\{[^}]*background:\s*transparent\s*!important;/);
    expect(css).toMatch(/\.lightbox-nav-btn\s*\{[^}]*border:\s*none\s*!important;/);
    expect(css).toMatch(/\.lightbox-nav-btn\s*\{[^}]*box-shadow:\s*none\s*!important;/);
  });

  it('Both desktop and mobile close (X) button have no visible background box or border', () => {
    // Desktop .lightbox-close-btn should be transparent and borderless
    expect(css).toMatch(/\.lightbox-close-btn\s*\{[^}]*background:\s*transparent\s*!important;/);
    expect(css).toMatch(/\.lightbox-close-btn\s*\{[^}]*border:\s*none\s*!important;/);
    expect(css).toMatch(/\.lightbox-close-btn\s*\{[^}]*box-shadow:\s*none\s*!important;/);
  });

  it('Mobile version hides navigation arrows', () => {
    // Under media query (max-width: 768px), .lightbox-nav-btn is hidden
    expect(css).toMatch(/@media[^{]*\(max-width:\s*768px\)[^}]*\{[\s\S]*?\.lightbox-nav-btn\s*\{[^}]*display:\s*none\s*!important;/);
  });

  it('Mobile version adapts image size to phone display width', () => {
    // .lightbox-img-card and .lightbox-img span 100% width and 100vw on mobile
    expect(css).toMatch(/@media[^{]*\(max-width:\s*768px\)[^}]*\{[\s\S]*?\.lightbox-img\s*\{[^}]*width:\s*100%\s*!important;[^}]*max-width:\s*100vw\s*!important;/);
    expect(css).toMatch(/@media[^{]*\(max-width:\s*768px\)[^}]*\{[\s\S]*?\.lightbox-img-card\s*\{[^}]*width:\s*100%\s*!important;[^}]*max-width:\s*100vw\s*!important;/);
  });

  it('Mobile touch swipe navigation logic is implemented in app.js', () => {
    expect(appJs).toContain('function initLightboxSwipe');
    expect(appJs).toContain('touchstart');
    expect(appJs).toContain('touchmove');
    expect(appJs).toContain('touchend');
    expect(appJs).toContain('nextLightboxImg');
    expect(appJs).toContain('prevLightboxImg');
  });

  it('Lightbox is only closed via X button and does not close when clicking blurred background', () => {
    const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    // Overlay div does not have onclick to close
    expect(html).not.toMatch(/id="lightbox-overlay"[^>]*onclick="closeLightbox/);
    // Close button has onclick to close
    expect(html).toMatch(/class="lightbox-close-btn"[^>]*onclick="closeLightbox/);
    // closeLightbox function in appJs only closes when target is close button or called without event
    expect(appJs).toContain('const isCloseBtn = e.target.classList.contains(\'lightbox-close-btn\') || e.target.closest(\'.lightbox-close-btn\');');
    expect(appJs).toContain('if (!isCloseBtn) return;');
  });

  it('Instagram Story-style progress bar is implemented and old counter badge is hidden', () => {
    const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    // Story bar element exists in HTML
    expect(html).toContain('id="lightbox-story-bar"');
    // CSS defines story bar and segments
    expect(css).toContain('.lightbox-story-bar');
    expect(css).toMatch(/\.lightbox-story-seg\s*\{[^}]*height:\s*6px;/);
    expect(css).toContain('.lightbox-story-seg.active');
    expect(css).toContain('.lightbox-story-seg.completed');
    // Active segment has no glow bloom (no large blur box-shadow)
    expect(css).not.toMatch(/\.lightbox-story-seg\.active\s*\{[^}]*box-shadow:[^;]*0 0 8px/);
    // Old counter badge is hidden
    expect(css).toMatch(/\.lightbox-counter-badge\s*\{[^}]*display:\s*none\s*!important;/);
    // app.js renders segments and has goToLightboxImg
    expect(appJs).toContain('lightbox-story-seg');
    expect(appJs).toContain('function goToLightboxImg');
  });

  it('Story bar spans the full image width and is positioned directly at the bottom edge of the image', () => {
    const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    // Inside index.html, lightbox-story-bar is inside lightbox-img-card
    expect(html).toMatch(/<div class="lightbox-img-card">[\s\S]*?<div id="lightbox-story-bar"/);
    // In desktop CSS, lightbox-story-bar is positioned at bottom: 0 with width: 100%
    expect(css).toMatch(/\.lightbox-story-bar\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*0;[^}]*width:\s*100%;/);
    // In mobile CSS, lightbox-story-bar is also bottom: 0 and width: 100%
    expect(css).toMatch(/@media[^{]*\(max-width:\s*768px\)[^}]*\{[\s\S]*?\.lightbox-story-bar\s*\{[^}]*position:\s*absolute\s*!important;[^}]*bottom:\s*0\s*!important;[^}]*width:\s*100%\s*!important;/);
  });

  it('Mobile lightbox caption text is enlarged for phone screens', () => {
    // Under mobile media query, .lightbox-caption has font-size of at least 16px or 17px
    expect(css).toMatch(/@media[^{]*\(max-width:\s*768px\)[^}]*\{[\s\S]*?\.lightbox-caption\s*\{[^}]*font-size:\s*1[67](\.\d+)?px\s*!important;/);
  });

  it('In mobile landscape orientation, image card and story bar stay within the image and viewport', () => {
    // Media query exists for landscape orientation on phones
    expect(css).toContain('@media (orientation: landscape) and (max-height: 600px)');
    // In landscape mode, navigation arrows remain hidden
    expect(css).toMatch(/@media[^{]*\(orientation:\s*landscape\)\s*and\s*\(max-height:\s*600px\)[^}]*\{[\s\S]*?\.lightbox-nav-btn\s*\{[^}]*display:\s*none\s*!important;/);
    // In landscape mode, image card wraps image cleanly with fit-content to prevent bar overflowing outside image
    expect(css).toMatch(/@media[^{]*\(orientation:\s*landscape\)\s*and\s*\(max-height:\s*600px\)[^}]*\{[\s\S]*?\.lightbox-img-card\s*\{[\s\S]*?fit-content\s*!important;/);
    // In landscape mode, height is constrained so story bar remains fully in viewport
    expect(css).toMatch(/@media[^{]*\(orientation:\s*landscape\)\s*and\s*\(max-height:\s*600px\)[^}]*\{[\s\S]*?\.lightbox-img-card\s*\{[\s\S]*?max-height:\s*calc\(100d?vh/);
    // In landscape mode, story bar stays at bottom of card
    expect(css).toMatch(/@media[^{]*\(orientation:\s*landscape\)\s*and\s*\(max-height:\s*600px\)[^}]*\{[\s\S]*?\.lightbox-story-bar\s*\{[\s\S]*?bottom:/);
    // app.js syncMobileMode recognizes landscape mobile dimensions
    expect(appJs).toMatch(/innerHeight\s*<=\s*550\s*&&\s*window\.innerWidth\s*<=\s*1024/);
  });
});
