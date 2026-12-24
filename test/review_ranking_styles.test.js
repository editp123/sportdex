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

  it('Mobile & iPad hide scrollbars globally and Jahresrückblick accordions default closed with independent toggle', () => {
    const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

    // Markup: both cards are accordions, both collapsed by default
    expect(html).toContain('review-highlights-grid');
    expect(html).toContain('review-rankings-grid');
    expect(html).toMatch(/class="chart-container review-accordion-card"\s+data-review-accordion="peaks"/);
    expect(html).toMatch(/class="chart-container review-accordion-card"\s+data-review-accordion="climbs"/);
    expect(html).not.toMatch(/data-review-accordion="peaks"[^>]*is-open/);
    expect(html).toContain("toggleReviewRankingAccordion('peaks')");
    expect(html).toContain("toggleReviewRankingAccordion('climbs')");

    // JS: scroll-lock removed + independent toggle (both can be open at once)
    expect(appJs).toContain("document.body.classList.remove('review-locked-layout')");
    expect(appJs).toContain('function toggleReviewRankingAccordion(section)');
    expect(appJs).not.toContain("otherCard.classList.remove('is-open')");
    expect(appJs).not.toMatch(/document\.addEventListener\('touchmove'[\s\S]{0,400}jahresrueckblick[\s\S]{0,400}passive:\s*false/);

    // CSS: global hidden scrollbars on mobile & iPad + inner .main-layout scroll container (prevents native iOS/Android root scrollbar)
    expect(css).toMatch(/html\.is-ipad-screen[\s\S]*?scrollbar-width:\s*none\s*!important;/);
    expect(css).toMatch(/@media\s*\(max-width:\s*768px\)[\s\S]*?body\s*\*\s*\{[^}]*scrollbar-width:\s*none\s*!important;/);
    expect(css).toMatch(/@media\s*\(max-width:\s*768px\)[\s\S]*?body\s*\*::-webkit-scrollbar\s*\{[^}]*display:\s*none\s*!important;/);
    expect(css).toMatch(/html\s+body:not\(\.protocol-locked-layout\)\s+\.main-layout[\s\S]*?overflow-y:\s*auto\s*!important;/);
    expect(css).toMatch(/html\s+body:not\(\.protocol-locked-layout\)\s+\.main-layout[\s\S]*?scrollbar-width:\s*none\s*!important;/);
    expect(css).not.toContain('html.review-locked-layout');
    expect(css).toMatch(/#tab-jahresrueckblick\.active\s*\{[^}]*gap:\s*18px\s*!important;/);
    expect(css).toMatch(/body\.is-ipad-screen\s+#tab-jahresrueckblick\.active\s*\{[^}]*gap:\s*20px\s*!important;/);
    expect(css).toMatch(/#tab-jahresrueckblick\s+\.review-highlights-grid\s*\{[^}]*gap:\s*18px\s*!important;/);
    expect(css).toMatch(/body\.is-ipad-screen\s+#tab-jahresrueckblick\s+\.review-highlights-grid\s*\{[^}]*gap:\s*20px\s*!important;/);
    expect(css).toMatch(/#tab-jahresrueckblick\s+\.review-accordion-card:not\(\.is-open\)\s*>\s*\.peaks-ranking\s*\{[^}]*display:\s*none\s*!important;/);
    expect(css).toMatch(/#tab-jahresrueckblick\s+\.review-accordion-card\.is-open\s*>\s*\.peaks-ranking\s*\{[\s\S]*?height:\s*auto\s*!important;[\s\S]*?max-height:\s*none\s*!important;[\s\S]*?overflow:\s*visible\s*!important;/);
  });
});
