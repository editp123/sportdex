import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Sticky Month Headers & Mobile Shared Friend Profile Modal', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

  it('Desktop & general month/day header cards have full-width margin bleed, solid background, and top extension', () => {
    // Check margin bleed and width
    expect(css).toMatch(/\.month-header-card,\s*\.day-header-card\s*\{[^}]*margin-left:\s*-12px\s*!important/);
    expect(css).toMatch(/\.month-header-card,\s*\.day-header-card\s*\{[^}]*margin-right:\s*-12px\s*!important/);
    expect(css).toMatch(/\.month-header-card,\s*\.day-header-card\s*\{[^}]*width:\s*calc\(100%\s*\+\s*24px\)\s*!important/);
    expect(css).toMatch(/\.month-header-card,\s*\.day-header-card\s*\{[^}]*background:\s*var\(--bg-main\)\s*!important/);

    // Check top pseudo-element extension to prevent cards from showing through above
    expect(css).toMatch(/\.month-header-card::before,\s*\.day-header-card::before\s*\{[^}]*top:\s*-30px/);
    expect(css).toMatch(/\.month-header-card::before,\s*\.day-header-card::before\s*\{[^}]*background:\s*var\(--bg-main\)\s*!important/);

    // Check day navigation has solid var(--bg-main) background
    expect(css).toMatch(/\.day-navigation\s*\{[^}]*background:\s*var\(--bg-main\)\s*!important/);
  });

  it('Mobile month/day header cards have full-width bleed to prevent cards showing through on sides', () => {
    expect(css).toMatch(/\.month-header-card,\s*\.day-header-card\s*\{[^}]*margin-left:\s*-10px\s*!important/);
    expect(css).toMatch(/\.month-header-card,\s*\.day-header-card\s*\{[^}]*width:\s*calc\(100%\s*\+\s*20px\)\s*!important/);
  });

  it('Mobile shared modal (#friend-profile-modal) occupies 100% of the screen', () => {
    // Overlay is fixed fullscreen 100vw / 100dvh without padding or border-radius
    expect(css).toMatch(/#friend-profile-modal\.modal-overlay\s*\{[^}]*width:\s*100vw\s*!important/);
    expect(css).toMatch(/#friend-profile-modal\.modal-overlay\s*\{[^}]*height:\s*100dvh\s*!important/);
    expect(css).toMatch(/#friend-profile-modal\.modal-overlay\s*\{[^}]*border-radius:\s*0\s*!important/);

    // Modal content takes entire viewport
    expect(css).toMatch(/#friend-profile-modal\s+\.modal-content[^{]*\{[^}]*width:\s*100vw\s*!important/);
    expect(css).toMatch(/#friend-profile-modal\s+\.modal-content[^{]*\{[^}]*height:\s*100dvh\s*!important/);
    expect(css).toMatch(/#friend-profile-modal\s+\.modal-content[^{]*\{[^}]*border-radius:\s*0\s*!important/);
    expect(css).toMatch(/#friend-profile-modal\s+\.modal-content[^{]*\{[^}]*overflow:\s*hidden\s*!important/);
  });

  it('Mobile modal body does not scroll outer edge, only items list is scrollable', () => {
    // Outer modal-body has overflow: hidden so outer edge cannot be scrolled
    expect(css).toMatch(/#friend-profile-modal\s+\.modal-body\s*\{[^}]*overflow:\s*hidden\s*!important/);

    // Items list is the only scrollable container with pan-y touch action
    expect(css).toMatch(/#friend-profile-modal\s+#friend-items-list\s*\{[^}]*overflow-y:\s*auto\s*!important/);
    expect(css).toMatch(/#friend-profile-modal\s+#friend-items-list\s*\{[^}]*touch-action:\s*pan-y\s*!important/);
    expect(css).toMatch(/#friend-profile-modal\s+#friend-items-list\s*\{[^}]*overscroll-behavior:\s*contain\s*!important/);
  });

  it('Touchmove handler in app.js locks scrolling outside #friend-items-list', () => {
    expect(appJs).toContain("const friendModal = document.getElementById('friend-profile-modal');");
    expect(appJs).toContain("inScrollList");
    expect(appJs).toContain("e.preventDefault()");
    expect(appJs).toContain("friend-profile-active");
  });

  it('Mobile segmented buttons: inactive buttons turn blue on hover, active button remains black in light mode', () => {
    // Inactive button turns blue on hover in light mode
    expect(css).toMatch(/body\.light-theme\s+\.mobile-seg-btn:not\(\.active\):hover[^{]*\{[^}]*color:\s*var\(--accent-blue,\s*#0284c7\)\s*!important/);
    expect(css).toMatch(/body\.light-theme\s+\.mobile-seg-btn:not\(\.active\):hover\s+span[^{]*\{[^}]*color:\s*var\(--accent-blue,\s*#0284c7\)\s*!important/);
    
    // Active button text stays black/slate (#0f172a) in light mode even when hovered
    expect(css).toMatch(/body\.light-theme\s+\.mobile-seg-btn\.active:hover\s+span[^{]*\{[^}]*color:\s*#0f172a\s*!important/);

    // Active button icon also stays black/slate (#0f172a) in light mode when hovered
    expect(css).toMatch(/body\.light-theme\s+\.mobile-seg-btn\.active:hover\s+i[^{]*\{[^}]*color:\s*#0f172a\s*!important/);

    // Ensure no hardcoded white hover exists for .mobile-seg-btn:hover
    expect(css).not.toMatch(/\.mobile-seg-btn:hover\s*\{[^}]*color:\s*#ffffff/);
  });

  it('Mobile modals slide up smoothly and desktop modals scale in', () => {
    expect(css).toContain('@keyframes mobileModalSlideUp');
    expect(css).toContain('animation: mobileModalSlideUp');
    expect(css).toContain('@keyframes cardEntrance');
    expect(css).toContain('animation: cardEntrance');
    expect(css).toContain('prefers-reduced-motion');
  });

  it('Mobile detail-modal is positioned above friend-profile-modal and Gesamt select has 71px width', () => {
    // Detail modal has higher z-index (4000) than friend profile modal (3500)
    expect(css).toMatch(/#detail-modal\.modal-overlay\s*\{[^}]*z-index:\s*4000\s*!important/);
    expect(css).toMatch(/#detail-modal\s+\.modal-content[^{]*\{[^}]*z-index:\s*4001\s*!important/);

    // Photo title modal and same-day photo modal sit above #detail-modal (desktop 3500 / mobile 4000)
    expect(css).toMatch(/#photo-title-modal[\s\S]*?z-index:\s*5000\s*!important/);
    expect(css).toMatch(/#photo-title-modal\s+\.modal-content\s*\{[^}]*z-index:\s*5001\s*!important/);
    expect(css).toMatch(/#same-day-photo-modal[\s\S]*?z-index:\s*4800\s*!important/);
    expect(css).toMatch(/\.same-day-photo-modal-content\s*\{[^}]*z-index:\s*4801\s*!important/);

    // Photo title save button has invisible/transparent box (uses filter-btn-apply instead of btn-save), is right-aligned, and says "Änderungen speichern"
    const indexHtmlCheck = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    expect(indexHtmlCheck).toMatch(/justify-content:\s*flex-end[\s\S]*?id="btn-save-photo-title"\s+class="filter-btn-apply"[\s\S]*?>\s*<i data-lucide="check"[^>]*><\/i>\s*Änderungen speichern\s*<\/button>/);
    expect(css).toMatch(/#photo-title-modal\s+#btn-save-photo-title[\s\S]*?background:\s*transparent\s*!important/);

    // Photo title input disables browser autocomplete/suggestion popup
    expect(indexHtmlCheck).toMatch(/id="photo-title-input"[^>]*autocomplete="off"/);
    expect(indexHtmlCheck).not.toMatch(/id="photo-title-input"[^>]*\blist=/);

    // Mobile stats timeframe width for "Gesamt" is 71px so it sits nicely to the right and is fully readable
    expect(css).toMatch(/#mobile-stats-timeframe\s*\{[^}]*width:\s*71px/);

    // Account field and card are removed from settings
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    expect(indexHtml).not.toContain('id="heading-account-section"');
    expect(indexHtml).not.toContain('id="account-status-card"');
  });

  it('Mobile active tab icon is white in dark mode and dark slate in light mode', () => {
    // Dark mode: active tab icon is white
    expect(css).toMatch(/body:not\(\.light-theme\)\s+\.mobile-seg-btn\.active\s+i[^{]*\{[^}]*color:\s*#ffffff\s*!important/);
    expect(css).toMatch(/body:not\(\.light-theme\)\s+\.mobile-seg-btn\.active:hover\s+i[^{]*\{[^}]*color:\s*#ffffff\s*!important/);
  });

  it('Mobile metric modal has Speichern button and no scrolling/bouncing', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    // Button has "Speichern" text and no checkmark icon
    expect(indexHtml).toMatch(/<button[^>]*id="btn-save-mobile-metric"[^>]*>\s*Speichern\s*<\/button>/);
    expect(indexHtml).not.toMatch(/id="btn-save-mobile-metric"[^>]*>[^<]*<i data-lucide="check"/);

    // Modal and body prevent scrolling and gestures
    expect(css).toMatch(/\.profile-metric-fullscreen-modal\s*\{[^}]*overflow:\s*hidden\s*!important/);
    expect(css).toMatch(/\.profile-metric-fullscreen-modal\s*\{[^}]*touch-action:\s*none\s*!important/);
    expect(css).toMatch(/\.mobile-metric-modal-body\s*\{[^}]*overflow:\s*hidden\s*!important/);

    // app.js prevents touchmove when metric modal is open
    expect(appJs).toContain("profile-metric-fullscreen-modal");
  });

  it('Mobile tour add menu slides up from bottom with animation and takes full width with detail view card-border divider', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    // Placed at root body level, not inside sticky activities header
    const headerIndex = indexHtml.indexOf('class="mobile-activities-header"');
    const headerEnd = indexHtml.indexOf('<!-- Klettern Section -->');
    const headerSnippet = indexHtml.substring(headerIndex, headerEnd);
    expect(headerSnippet).not.toContain('id="mobile-tour-add-menu"');
    expect(indexHtml).toContain('id="mobile-tour-add-menu"');
    expect(css).toMatch(/\.mobile-tour-add-menu\.active\s*\{[^}]*z-index:\s*4500\s*!important/);
    expect(css).toMatch(/\.mobile-tour-add-card\s*\{[^}]*width:\s*100vw\s*!important/);
    expect(css).toMatch(/\.mobile-tour-add-card\s*\{[^}]*animation:\s*mobileTourAddSlideUp/);
    expect(css).toMatch(/\.mobile-tour-add-header\s*\{[^}]*border-bottom:\s*1px\s+solid\s+var\(--card-border\)\s*!important/);
    expect(css).toMatch(/\.mobile-tour-add-option:hover/);
  });

  it('GPX modal steps toggle active class so all fields are visible and editable on mobile', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    expect(indexHtml).toMatch(/class="[^"]*active"[^>]*id="gpx-step-1"/);
    expect(appJs).toMatch(/step1\.classList\.add\(['"]active['"]\)/);
    expect(appJs).toMatch(/step2\.classList\.add\(['"]active['"]\)/);
    expect(css).toMatch(/\.gpx-step-page\.active\s*\{[^}]*display:\s*block\s*!important/);
  });

  it('Map floating tools overlay in light mode matches desktop light styling', () => {
    // White background and light border
    expect(css).toMatch(/body\.light-theme\s+#detail-modal\s+#map-container-wrapper\s+\.map-tools-overlay[^{]*\{[^}]*background:\s*#ffffff\s*!important/);
    expect(css).toMatch(/body\.light-theme\s+#detail-modal\s+#map-container-wrapper\s+\.map-tools-overlay[^{]*\{[^}]*border:\s*1px\s+solid\s+#cbd5e1\s*!important/);

    // Dark icons and borders
    expect(css).toMatch(/body\.light-theme\s+#detail-modal\s+\.map-tools-overlay\s+\.map-tool-btn\s+i[^{]*\{[^}]*color:\s*#0f172a\s*!important/);
    expect(css).toMatch(/body\.light-theme\s+#detail-modal\s+\.map-tools-overlay\s+#btn-fullscreen-map[^{]*\{[^}]*color:\s*#0f172a\s*!important/);
    expect(css).toMatch(/body\.light-theme\s+#detail-modal\s+\.map-tools-overlay\s+\.sportdex-map-switcher-ctrl\s+\.leaflet-control-layers-toggle[^{]*\{[^}]*filter:\s*none\s*!important/);
  });

  it('Mobile peaks ranking gives enough space for elevation column (72px)', () => {
    expect(css).toMatch(/\.peaks-ranking-header,\s*\.peak-ranking-item\s*\{[^}]*72px\s*!important/);
  });

  it('Difficulty progression chart is simply titled Schwierigkeits-Entwicklung across all versions', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    expect(indexHtml).toContain('<h3>Schwierigkeits-Entwicklung</h3>');
    expect(indexHtml).not.toContain('<h3>Schwierigkeits-Entwicklung (Tagesbestwert)</h3>');
  });

  it('Mobile tour detail modal-content has animation: none to prevent jump and gray flash on minimizing fullscreen', () => {
    expect(css).toMatch(/#detail-modal\.mobile-tour-active\s+\.modal-content[^{]*\{[^}]*animation:\s*none\s*!important/);
    expect(css).toMatch(/#detail-modal\.mobile-tour-active\s+\.modal-content[^{]*\{[^}]*transform:\s*none\s*!important/);
    expect(css).toMatch(/#detail-modal\s+\.modal-content[^{]*\{[^}]*animation:\s*mobileModalSlideUp/);
  });

  it('Mobile tour add menu has no boxes around options, no icons, X button on top right, and backdrop cannot be clicked to dismiss', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    // Backdrop has no onclick (cannot exit by clicking into the blurred area)
    expect(indexHtml).toMatch(/<div class="mobile-tour-add-backdrop"><\/div>/);
    expect(indexHtml).not.toMatch(/<div class="mobile-tour-add-backdrop"[^>]*onclick/);

    // X close button exists in top right header before "Manuell eintragen"
    expect(indexHtml).toMatch(/class="mobile-tour-add-header"[^>]*>[\s\S]*?class="mobile-tour-add-close"[\s\S]*?Manuell eintragen/);

    // Option buttons have transparent background and border
    expect(css).toMatch(/\.mobile-tour-add-option\s*\{[^}]*background:\s*transparent\s*!important/);

    // Icons removed / hidden
    expect(indexHtml).not.toMatch(/class="mobile-tour-add-option"[\s\S]*?<i data-lucide="pencil"/);
    expect(indexHtml).not.toMatch(/class="mobile-tour-add-option"[\s\S]*?<i data-lucide="upload-cloud"/);
    expect(css).toMatch(/\.mobile-tour-add-option\s+\.option-icon\s*\{[^}]*display:\s*none\s*!important/);
  });

  it('Klettersteig difficulty badge retains original band colors, has no dark border, and matches height and font size of activity-sport-pill', () => {
    expect(css).toMatch(/\.activity-sport-pill\s*\{[^}]*height:\s*32px/);
    expect(css).toMatch(/\.vf-detail-badge\s*\{[^}]*height:\s*32px/);
    expect(css).toMatch(/\.vf-detail-badge\s*\{[^}]*font-size:\s*14px/);
    expect(css).toMatch(/\.vf-detail-badge\s*\{[^}]*font-weight:\s*700/);
    expect(css).toMatch(/\.vf-detail-badge\s*\{[^}]*border-radius:\s*8px/);
    expect(css).toMatch(/\.vf-detail-badge\s*\{[^}]*border:\s*none\s*!important/);
    expect(css).toMatch(/#detail-modal\s+\.activity-sport-pill[^{]*\{[^}]*height:\s*24px\s*!important/);
    expect(css).toMatch(/#detail-modal\s+\.vf-detail-badge[^{]*\{[^}]*height:\s*24px\s*!important/);
    expect(css).toMatch(/#detail-modal\s+\.vf-detail-badge[^{]*\{[^}]*font-size:\s*11\.5px\s*!important/);
    expect(css).toMatch(/#detail-modal\s+\.vf-detail-badge[^{]*\{[^}]*border-radius:\s*6px\s*!important/);
    expect(appJs).toMatch(/--vf-color/);
    expect(appJs).not.toMatch(/vf-detail-badge\s+badge-klettersteig/);
  });

  it('Batch action bar displays responsive Löschen label and compact padding on mobile so Fertig is fully inside', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    expect(indexHtml).toContain('class="batch-label-desktop">In den Papierkorb</span>');
    expect(indexHtml).toContain('class="batch-label-mobile">Löschen</span>');
    expect(css).toMatch(/\.batch-label-desktop\s*\{[^}]*display:\s*none\s*!important/);
    expect(css).toMatch(/\.batch-label-mobile\s*\{[^}]*display:\s*inline\s*!important/);
    expect(css).toMatch(/\.batch-action-bar\s*\{[^}]*padding:\s*6px\s+10px\s*!important/);
    expect(css).toMatch(/\.batch-action-bar\s*\{[^}]*overflow:\s*hidden\s*!important/);
  });

  it('Climb entry modal steps toggle active class and inactive step is hidden on mobile', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    expect(indexHtml).toMatch(/class="[^"]*active"[^>]*id="climb-step-1"/);
    expect(indexHtml).not.toMatch(/class="[^"]*active"[^>]*id="climb-step-2"/);
    expect(appJs).toMatch(/step1\.classList\.remove\(['"]active['"]\)/);
    expect(appJs).toMatch(/step2\.classList\.add\(['"]active['"]\)/);
    expect(appJs).toMatch(/step1\.classList\.add\(['"]active['"]\)/);
    expect(appJs).toMatch(/step2\.classList\.remove\(['"]active['"]\)/);
    expect(css).toMatch(/#climb-step-1:not\(\.active\)/);
    expect(css).toMatch(/#climb-step-2:not\(\.active\)/);
  });

  it('Color palette on mobile displays 11 centered colors and reliable two-state swipe without jumping back', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    // Color picker exists and has full-width edit-color-row
    expect(indexHtml).toContain('id="color-picker"');
    expect(indexHtml).toContain('class="edit-color-row"');

    // Arrows removed in favor of native swipe gesture
    expect(indexHtml).not.toContain('id="climb-color-prev"');
    expect(indexHtml).not.toContain('id="climb-color-next"');

    // Mobile CSS: scroll-snap-type: none to eliminate jump-back bug, centered via margin: 0 auto, max-width: 100%
    expect(css).toMatch(/\.edit-color-row\s*\{[^}]*scroll-snap-type:\s*none\s*!important/);
    expect(css).toMatch(/\.edit-color-row\s*\{[^}]*touch-action:\s*pan-y\s*!important/);
    expect(css).toMatch(/\.edit-color-row\s*\{[^}]*max-width:\s*100%\s*!important/);
    expect(css).toMatch(/\.edit-color-row\s*\{[^}]*margin:\s*0\s+auto\s*!important/);
    // Dots are allowed to grow larger without being clamped to 28px
    expect(css).not.toMatch(/\.edit-color-dot\s*\{[^}]*max-width:\s*28px/);

    // JS touch gesture handler for centered two-state snap swiping without jumping back
    expect(appJs).toContain('function initMobileColorSwipe');
    expect(appJs).toContain('initMobileColorSwipe(\'color-picker\')');
    expect(appJs).toContain('updateLastDotVisibility');
    expect(appJs).toContain('updateLayout');

    // Desktop retains original full width & spacing
    expect(css).toMatch(/\.edit-color-row\s*\{[^}]*justify-content:\s*space-between/);
  });

  it('Color slider widget renders continuous gradient track, clean circular thumb with pure white ring, 12 tick dots, and micro-animations', () => {
    // JS renderer
    expect(appJs).toContain('function renderColorSlider');
    expect(appJs).toContain('color-slider-wrapper');
    expect(appJs).toContain('color-slider-track');
    expect(appJs).toContain('color-slider-thumb');
    expect(appJs).not.toContain('color-slider-notch');
    expect(appJs).toContain('color-slider-ticks');
    expect(appJs).toContain('color-slider-tick');

    // CSS structure and animations
    expect(css).toContain('.color-slider-wrapper');
    expect(css).toContain('.color-slider-track');
    expect(css).toContain('.color-slider-thumb');
    expect(css).not.toContain('.color-slider-notch');
    expect(css).toContain('.color-slider-ticks');
    expect(css).toMatch(/border:\s*3px\s+solid\s+#ffffff/);
    expect(css).toMatch(/@keyframes\s+thumb-snap-bounce/);
    expect(css).toMatch(/@keyframes\s+tick-snap-pulse/);
    expect(css).toContain('.bounce-snap');
    expect(css).toContain('.pulse-snap');

    // 13-color linear gradient on track
    expect(css).toMatch(/linear-gradient\(\s*to\s+right/);
    expect(css).toContain('#EF4444');
    expect(css).toContain('#F97316');
    expect(css).toContain('#FACC15');
    expect(css).toContain('#22C55E');
    expect(css).toContain('#14B8A6');
    expect(css).toContain('#0EA5E9');
    expect(css).toContain('#2563EB');
    expect(css).toContain('#A855F7');
    expect(css).toContain('#EC4899');
    expect(css).toContain('#78350F');
    expect(css).toContain('#FFFFFF');
    expect(css).toContain('#64748B');
    expect(css).toContain('#000000');
  });

  it('Custom form suggestions dropdown (autocomplete) provides reliable mobile touch handling and replaces broken native datalists', () => {
    // CSS Verification
    expect(css).toContain('.sportdex-suggestions-menu');
    expect(css).toContain('.sportdex-suggestion-item');
    expect(css).toContain('.sportdex-suggestion-match');
    expect(css).toMatch(/\.sportdex-suggestions-menu\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/\.sportdex-suggestions-menu\s*\{[^}]*z-index:\s*999999/);
    expect(css).toMatch(/\.sportdex-suggestions-menu\s*\{[^}]*touch-action:\s*pan-y/);
    expect(css).toMatch(/\.sportdex-suggestions-menu\s*\{[^}]*overscroll-behavior:\s*contain/);
    expect(css).toMatch(/\.sportdex-suggestion-item\s*\{[^}]*min-height:\s*42px/);
    expect(css).toMatch(/\.sportdex-suggestion-item\s*\{[^}]*flex-shrink:\s*0/);
    expect(css).toMatch(/\.input-box\.has-suggestions\s*\{[^}]*padding-right:\s*38px\s*!important/);

    // Gray accents instead of blue
    expect(css).not.toMatch(/\.sportdex-suggestion-item:hover[^{]*\{[^}]*color:\s*#38bdf8/);
    expect(css).not.toMatch(/\.sportdex-suggestion-match\s*\{[^}]*color:\s*#38bdf8/);
    expect(css).toMatch(/\.sportdex-suggestion-item:hover,\s*\.sportdex-suggestion-item\.highlighted\s*\{[^}]*background-color:\s*rgba\(148,\s*163,\s*184,\s*0\.18\)/);

    // JS Verification
    expect(appJs).toContain('function setupSuggestionInputs');
    expect(appJs).toContain('function showSuggestionsMenu');
    expect(appJs).toContain('function hideSuggestionsMenu');
    expect(appJs).toContain('function getSuggestionsMenu');
    expect(appJs).toContain('window.FORM_SUGGESTIONS_DATA');
    expect(appJs).toContain('input.removeAttribute(\'list\')'); // Removes native datalist to fix mobile bug
    expect(appJs).toContain('input.setAttribute(\'autocomplete\', \'off\')');

    // Touch and pointer events handle mobile responsiveness without losing input focus or dropping taps
    expect(appJs).toContain('isTouchScrolling');
    expect(appJs).toContain('justSelected');
    expect(appJs).toContain('suggestionsMenuEl.addEventListener(\'pointerdown\'');
    expect(appJs).toContain('itemEl.addEventListener(\'touchend\'');
    expect(appJs).toContain('itemEl.addEventListener(\'click\'');

    // Mobile touchmove scroll-lock allows scrolling on .sportdex-suggestions-menu
    expect(appJs).toContain('scrollable = e.target.closest(\'#entries-list, #tours-list, .modal.active, .modal-content, .modal-body, .mobile-tour-add-menu, .map-container-box, .leaflet-container, .sportdex-suggestions-menu\')');

    // Does not pop open automatically on focus
    expect(appJs).not.toMatch(/input\.addEventListener\(['"]focus['"],\s*\(\)\s*=>\s*\{[^}]*showSuggestionsMenu/);

    // Modals initialize suggestion inputs and close previous dropdowns
    expect(appJs).toMatch(/openClimbManualModal\(\)[^{]*\{[\s\S]*hideSuggestionsMenu\(\)[\s\S]*setupSuggestionInputs\(\)/);
    expect(appJs).toMatch(/switchClimbStep\([^)]*\)[^{]*\{[\s\S]*hideSuggestionsMenu\(\)[\s\S]*setupSuggestionInputs\(\)/);
    expect(appJs).toMatch(/openTourManualModal\(\)[^{]*\{[\s\S]*hideSuggestionsMenu\(\)[\s\S]*setupSuggestionInputs\(\)/);
    expect(appJs).toMatch(/setupEditForm\([^)]*\)[^{]*\{[\s\S]*hideSuggestionsMenu\(\)[\s\S]*setupSuggestionInputs\(\)/);
  });

  it('uses Einheitsübersicht for shared climbs, Monatsübersicht for shared tours, and transparent Alle-Tage bar in friend profile', () => {
    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const cssCode = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    expect(appCode).toContain('function appendGroupedClimbingCards(');
    expect(appCode).toContain('function appendGroupedTourCards(');
    expect(appCode).toMatch(/renderFriendProfileContent[\s\S]*?appendGroupedTourCards\(fragment,\s*displayedItems,\s*dayIndex === 0,\s*'friend-mini-map-',\s*true\)[\s\S]*?appendGroupedClimbingCards\(fragment,\s*displayedItems,\s*dayIndex === 0,\s*true\)/);
    expect(appCode).not.toContain('Geteilte Touren');
    expect(appCode).not.toContain('Geteilte Klettereien');
    expect(appCode).not.toContain('friend-list-title');
    expect(appCode).not.toContain('friend-list-count');
    expect(appCode).toContain('["tours-list", "entries-list", "friend-items-list"]');

    expect(cssCode).toMatch(/#friend-profile-modal \.day-navigation\s*\{[^}]*background:\s*transparent\s*!important/);
    expect(cssCode).not.toMatch(/#friend-profile-modal \.list-header/);
    expect(cssCode).toMatch(/#friend-profile-modal \.month-header-card,\s*#friend-profile-modal \.day-header-card\s*\{[^}]*background:\s*var\(--modal-bg\)\s*!important/);
  });
});
