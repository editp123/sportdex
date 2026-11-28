import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

const Grades = require('../grades.js');

describe('Grades Overhaul Architecture & Integration', () => {
  const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

  it('index.html contains grades.js script tag before app.js', () => {
    expect(indexHtml).toMatch(/<script src="(?:dist\/)?grades(?:\.min)?\.js(\?v=[^"]+)?"/);
    const gradesPos = indexHtml.search(/(?:dist\/)?grades(?:\.min)?\.js/);
    const appPos = indexHtml.search(/(?:dist\/)?app(?:\.core)?(?:\.min)?\.js/);
    expect(gradesPos).toBeGreaterThan(0);
    expect(appPos).toBeGreaterThan(gradesPos);
  });

  it('index.html Settings preferences offer all required climbing and bouldering systems', () => {
    expect(indexHtml).toContain('<option value="UIAA">UIAA</option>');
    expect(indexHtml).toContain('<option value="FRENCH">Französisch</option>');
    expect(indexHtml).toContain('<option value="YDS">YDS (USA)</option>');
    expect(indexHtml).not.toContain('<option value="SAXON">Sächsisch</option>');
    expect(indexHtml).not.toContain('<option value="EWBANK">Ewbank</option>');
    expect(indexHtml).toContain('<option value="FB">Fontainebleau (Fb)</option>');
    expect(indexHtml).toContain('<option value="V_SCALE">V-Skala</option>');
  });

  it('index.html climb manual modal includes independent Skala stepper and single grade slider', () => {
    expect(indexHtml).toContain('id="climb-system-stepper"');
    expect(indexHtml).toContain('id="climb-selected-system"');
    expect(indexHtml).toContain('id="climb-system-prev"');
    expect(indexHtml).toContain('id="climb-system-next"');
    expect(indexHtml).toContain('id="climb-system-display"');
    expect(indexHtml).toContain('id="slider-uiaa"');
    expect(indexHtml).not.toContain('id="slider-franz"');
  });

  it('normalizeLegacyEntry preserves all climb metadata without loss', () => {
    const legacyClimb = {
      id: 1731580000000,
      updatedAt: 1731580000000,
      date: '2026-05-12',
      timeStr: '14:30',
      kletterart: 'Felsklettern',
      routeName: 'Supercrack of the Desert',
      location: 'Indian Creek, USA',
      partner: 'Alex',
      pitches: 1,
      uiaa: '-',
      franz: '6c',
      band: 'Experte',
      farbeHex: '#64748B',
      farbeName: 'Grau',
      begehung: 'Vorstieg',
      subBegehung: 'Onsight',
      attempts: 1,
      hangCount: null,
      remark: 'Unfassbar schöner Riss!',
      images: ['data:image/jpeg;base64,...']
    };

    const norm = Grades.normalizeLegacyEntry(legacyClimb);

    // Metadata preservation
    expect(norm.id).toBe(legacyClimb.id);
    expect(norm.date).toBe('2026-05-12');
    expect(norm.routeName).toBe('Supercrack of the Desert');
    expect(norm.location).toBe('Indian Creek, USA');
    expect(norm.partner).toBe('Alex');
    expect(norm.pitches).toBe(1);
    expect(norm.begehung).toBe('Vorstieg');
    expect(norm.subBegehung).toBe('Onsight');
    expect(norm.attempts).toBe(1);
    expect(norm.remark).toBe('Unfassbar schöner Riss!');
    expect(norm.images).toEqual(['data:image/jpeg;base64,...']);

    // Canonical fields added
    expect(norm.original_system).toBe('FRENCH');
    expect(norm.original_grade).toBe('6c');
    expect(typeof norm.canonical_score).toBe('number');
    expect(norm.canonical_score).toBe(14);
  });

  it('normalizeLegacyEntry handles pure UIAA legacy ascents correctly', () => {
    const uiaaClimb = {
      id: 12345,
      date: '2025-08-01',
      kletterart: 'Alpinklettern',
      routeName: 'Große Zinne Nordwand (Comici)',
      location: 'Dolomiten',
      uiaa: '7',
      franz: '-'
    };
    const norm = Grades.normalizeLegacyEntry(uiaaClimb);
    expect(norm.original_system).toBe('UIAA');
    expect(norm.original_grade).toBe('7');
    expect(norm.canonical_score).toBe(12.2);
  });

  it('normalizeLegacyEntry handles pure V-Scale legacy bouldering ascents correctly', () => {
    const vClimb = {
      id: 54321,
      date: '2025-09-10',
      kletterart: 'Bouldern',
      routeName: 'Midnight Lightning',
      location: 'Camp 4, Yosemite',
      uiaa: 'V8',
      franz: '-'
    };
    const norm = Grades.normalizeLegacyEntry(vClimb);
    expect(norm.original_system).toBe('V_SCALE');
    expect(norm.original_grade).toBe('V8');
    expect(norm.canonical_score).toBe(20.9);
  });

  it('formatGrade displays original directly when matching preferred scale, or converts and displays target scale without orig note in detail view', () => {
    const entry = {
      kletterart: 'Felsklettern',
      original_system: 'FRENCH',
      original_grade: '5b',
      canonical_score: 13.0
    };

    // User preference = FRENCH -> directly original
    const displayFrench = Grades.formatGrade(entry, { climbScale: 'FRENCH' }, true);
    expect(displayFrench).toBe('FR 5b');

    // User preference = UIAA -> target grade without original note
    const displayUiaaDetail = Grades.formatGrade(entry, { climbScale: 'UIAA' }, true);
    expect(displayUiaaDetail).toBe('UIAA 7+');
    expect(displayUiaaDetail).not.toContain('orig.');

    // Badge / short display (preview card): only target grade, no original suffix
    const displayShort = Grades.formatGrade(entry, { climbScale: 'UIAA' }, false);
    expect(displayShort).toBe('7+');
    expect(displayShort).not.toContain('orig.');
  });

  it('getStoredEntries in app.js normalizes all climbs with Grades.normalizeLegacyEntry', () => {
    expect(appJs).toContain('async function getStoredEntries()');
    expect(appJs).toContain('Grades.normalizeLegacyEntry(e)');
  });

  it('migrateLegacyClimbsInIndexedDB in app.js upgrades legacy climbs in DB losslessly', () => {
    expect(appJs).toContain('async function migrateLegacyClimbsInIndexedDB()');
    expect(appJs).toContain('await migrateLegacyClimbsInIndexedDB()');
    expect(appJs).toMatch(/store\.put\(normalized\)|dbPut\("klettern", normalized\)/);
  });

  it('statistics and review ranking in app.js use canonical_score', () => {
    expect(appJs).toContain('canonical_score');
    expect(appJs).toContain('renderReviewClimbs');
    expect(appJs).toContain('b.canonical_score - a.canonical_score');
  });

  it('mobile climbing scale stepper buttons and slider have resilient touch and inline handlers', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // index.html checks
    expect(indexHtml).toContain('id="climb-system-prev" onclick="cycleCreateGradeSystem(-1)"');
    expect(indexHtml).toContain('id="climb-system-next" onclick="cycleCreateGradeSystem(1)"');
    expect(indexHtml).toContain('id="climb-system-display" onclick="cycleCreateGradeSystem(1)"');
    expect(indexHtml).toContain('id="slider-uiaa" class="grade-slider-input"');
    expect(indexHtml).toContain('oninput="updateCreateGradeSlidersUI(parseInt(this.value) || 0)"');

    // app.js window exports
    expect(appJs).toContain('window.cycleCreateGradeSystem = cycleCreateGradeSystem;');
    expect(appJs).toContain('window.updateCreateGradeSlidersUI = updateCreateGradeSlidersUI;');
    expect(appJs).toContain('window.reconfigureCreateGradeSliders = reconfigureCreateGradeSliders;');
    expect(appJs).toContain('window.updateArtStepper = updateArtStepper;');

    // app.js mobile preferences modal does not contain obsolete scales
    expect(appJs).not.toMatch(/data-val="SAXON"/);
    expect(appJs).not.toMatch(/data-val="EWBANK"/);

    // style.css pointer-events & touch-action
    expect(css).toMatch(/\.filter-step-btn\s+svg[^{]*\{[^}]*pointer-events:\s*none\s*!important/);
    expect(css).toMatch(/\.grade-slider-wrap[^{]*\{[^}]*touch-action:\s*none\s*!important/);
  });

  it('guarantees offline and mobile resilience with bundled Grades engine, clean script loading, and touch binding', () => {
    // 1. app.js bundles the Grades engine at the top so it never depends on an external file
    expect(appJs).toContain('SPORTDEX GRADES ENGINE (IRCRA CANONICAL SCALE - BUNDLED)');
    expect(appJs).toContain('global.Grades = GradesModule;');

    // 2. index.html does not load missing dead scripts like bike_tour_data.js
    expect(indexHtml).not.toContain('bike_tour_data.js');

    // 3. index.html cache busting query is v=13.x
    expect(indexHtml).toMatch(/(?:dist\/)?grades(?:\.min)?\.js\?v=13\.\d+/);
    expect(indexHtml).toMatch(/(?:dist\/)?app(?:\.core)?(?:\.min)?\.js\?v=13\.\d+/);

    // 4. Step 2 does not auto-focus route-name on mobile screens (avoiding keyboard takeover and dropped touches)
    expect(appJs).toMatch(/rInput && !rInput\.value && window\.innerWidth > 768/);

    // 5. Stepper buttons use direct touchend and click binding
    expect(appJs).toContain('bindTouchOrClick(sysPrevBtn');
    expect(appJs).toContain('bindTouchOrClick(sysNextBtn');

    // 6. grades.js uses robust metadata access compatible with older mobile WebViews
    const gradesSource = fs.readFileSync(path.resolve(__dirname, '../grades.js'), 'utf-8');
    expect(gradesSource).not.toContain('SYSTEM_METADATA[key]?.short');
    expect(gradesSource).toContain('(SYSTEM_METADATA[key] && SYSTEM_METADATA[key].short) || key');
  });

  it('positions Anzahl der Seillängen to the right of Partner (under Ort) when Alpinklettern is selected', () => {
    // index.html layout
    expect(indexHtml).toContain('id="climb-partner-row"');
    expect(indexHtml).toContain('id="climb-partner-group"');
    expect(indexHtml).toContain('id="climb-pitches-group"');
    expect(indexHtml).toContain('Anzahl der Seillängen');
    expect(indexHtml).toContain('id="climb-pitches"');

    // Ensure climb-partner-row has grid-2 and contains both partner and pitches groups
    const partnerRowHtml = indexHtml.slice(indexHtml.indexOf('id="climb-partner-row"'), indexHtml.indexOf('id="climb-step-2"'));
    expect(partnerRowHtml).toContain('id="climb-partner-group"');
    expect(partnerRowHtml).toContain('id="climb-pitches-group"');

    // style.css rules for grid positioning
    const cssSource = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
    expect(cssSource).toContain('#climb-partner-row #climb-partner-group');
    expect(cssSource).toContain('#climb-partner-row:has(#climb-pitches-group.visible) #climb-partner-group');

    // app.js updateArtStepper logic sets partnerGroup gridColumn based on Alpinklettern
    expect(appJs).toContain("artObj.value === 'Alpinklettern'");
    expect(appJs).toContain("pitchesGroup.classList.toggle('visible', isAlpin)");
    expect(appJs).toContain("partnerGroup.style.gridColumn = isAlpin ? 'auto' : '1 / -1'");
  });
});
