import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Jahresrückblick Rankings: Mobile Font Sizes & Desktop Scrollbar', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');

  it('Schwerste Klettereien container has no-scrollbar class and ID in index.html', () => {
    expect(html).toContain('id="review-climbs-scroll-container"');
    expect(html).toContain('class="peaks-ranking no-scrollbar"');
  });

  it('Desktop scrollbar for review climbs ranking is invisible', () => {
    expect(css).toMatch(/#review-climbs-scroll-container[\s\S]*?scrollbar-width:\s*none/);
    expect(css).toMatch(/#review-climbs-scroll-container::-webkit-scrollbar[\s\S]*?display:\s*none/);
    expect(css).toMatch(/scrollbar-gutter:\s*auto/);
  });

  it('Mobile ranking items have increased font size and non-overlapping grid columns', () => {
    // Check mobile grid template columns (giving elevation column ample room to prevent truncation like "2.52...")
    expect(css).toMatch(/grid-template-columns:\s*22px\s+minmax\(0,\s*1\.35fr\)\s+minmax\(0,\s*1fr\)\s+72px\s*!important/);

    // Check landscape grid template columns
    expect(css).toMatch(/@media\s*\(orientation:\s*landscape\)\s*and\s*\(max-height:\s*550px\)[\s\S]*?grid-template-columns:\s*26px\s+minmax\(0,\s*1\.25fr\)\s+minmax\(0,\s*1fr\)\s+72px\s*!important/);

    // Check position font-size
    expect(css).toMatch(/\.peak-ranking-position\s*\{[^}]*font-size:\s*13\.5px\s*!important/);

    // Check peak/route name font-size
    expect(css).toMatch(/\.peak-ranking-name\s*\{[^}]*font-size:\s*13\.5px\s*!important/);

    // Check category/mountain font-size
    expect(css).toMatch(/\.peak-ranking-mountain\s*\{[^}]*font-size:\s*11\.5px\s*!important/);

    // Check height/grade font-size
    expect(css).toMatch(/\.peak-ranking-height\s*\{[^}]*font-size:\s*13\.5px\s*!important/);
  });

  it('Desktop header prevents navigation shift without root gutter gap when switching to short tabs', () => {
    // Header uses dynamic padding compensation so the background reaches full width without an ugly scrollbar gap
    expect(css).toMatch(/\.header\s*\{[\s\S]*?padding-right:\s*calc\(32px\s*\+\s*var\(--desktop-scrollbar-offset,\s*0px\)\);/);
    expect(css).not.toMatch(/html\s*\{[^}]*scrollbar-gutter:\s*stable;/);
  });
});
