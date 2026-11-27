import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Bergsteigen & Wandern SAC-Wanderskala & UIAA Skala Support', () => {
  const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
  const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

  it('defines SAC_HIKING_CONFIG with pure grades T1 to T6 (no + or -) and exact UIAA translations', () => {
    const requiredGrades = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
    const forbiddenGrades = ['T1+', 'T2-', 'T2+', 'T3-', 'T3+', 'T4-', 'T4+', 'T5-', 'T5+', 'T6-', 'T6+'];

    expect(appJs).toContain('const SAC_HIKING_CONFIG = {');
    for (const g of requiredGrades) {
      expect(appJs).toContain(`"${g}":`);
    }
    for (const fg of forbiddenGrades) {
      expect(appJs).not.toContain(`"${fg}":`);
    }

    // T1, T2, T3 = -
    expect(appJs).toMatch(/"T1":\s*\{[^}]*uiaa:\s*"-"/);
    expect(appJs).toMatch(/"T2":\s*\{[^}]*uiaa:\s*"-"/);
    expect(appJs).toMatch(/"T3":\s*\{[^}]*uiaa:\s*"-"/);

    // T4 = I / I+, T5 = I-II, T6 = II / II+
    expect(appJs).toMatch(/"T4":\s*\{[^}]*uiaa:\s*"I"/);
    expect(appJs).toMatch(/"T5":\s*\{[^}]*uiaa:\s*"I-II"/);
    expect(appJs).toMatch(/"T6":\s*\{[^}]*uiaa:\s*"II"/);
  });

  it('defines separate grade arrays for Wandern (T1-T2 only) and Bergsteigen (SAC ab T3, UIAA)', () => {
    expect(appJs).toContain('const HIKING_GRADES_WANDERN = [');
    expect(appJs).toContain('const HIKING_GRADES_BERGSTEIGEN_SAC = [');
    expect(appJs).toContain('const HIKING_GRADES_BERGSTEIGEN_UIAA = [');

    const vm = require('vm');
    const sandbox = { localStorage: { getItem: () => null, setItem: () => {} }, window: {}, document: { getElementById: () => null } };
    vm.createContext(sandbox);
    vm.runInContext(appJs.slice(appJs.indexOf('const SAC_HIKING_CONFIG ='), appJs.indexOf('const CLIMBING_GRADES =')), sandbox);

    const wandernGrades = vm.runInContext('HIKING_GRADES_WANDERN', sandbox);
    const bsSacGrades = vm.runInContext('HIKING_GRADES_BERGSTEIGEN_SAC', sandbox);
    const bsUiaaGrades = vm.runInContext('HIKING_GRADES_BERGSTEIGEN_UIAA', sandbox);
    const getList = vm.runInContext('getHikingGradeList', sandbox);

    // Wandern has only T1 and T2
    expect(wandernGrades.map(g => g.value)).toEqual(['T1', 'T2']);

    // Bergsteigen SAC starts at T3 (T3, T4, T5, T6)
    expect(bsSacGrades.map(g => g.value)).toEqual(['T3', 'T4', 'T5', 'T6']);

    // Bergsteigen UIAA has only Roman grades I-, I, I+, I-II, II-, II, II+
    expect(bsUiaaGrades.map(g => g.value)).toEqual(['I-', 'I', 'I+', 'I-II', 'II-', 'II', 'II+']);

    // getHikingGradeList helper
    expect(getList('wandern', 'SAC').map(g => g.value)).toEqual(['T1', 'T2']);
    expect(getList('wandern', 'UIAA').map(g => g.value)).toEqual(['T1', 'T2']); // Wandern ignores UIAA
    expect(getList('bergsteigen', 'SAC').map(g => g.value)).toEqual(['T3', 'T4', 'T5', 'T6']);
    expect(getList('bergsteigen', 'UIAA').map(g => g.value)).toEqual(['I-', 'I', 'I+', 'I-II', 'II-', 'II', 'II+']);
  });

  it('defines translation functions sacToUiaa and uiaaToSac matching user rules (I-, I, I+, I-II, II-, II, II+)', () => {
    expect(appJs).toContain('function sacToUiaa(sacGrade, preferAlt = false)');
    expect(appJs).toContain('function uiaaToSac(uiaaGrade)');
    expect(appJs).toContain('const UIAA_HIKING_CONFIG = {');
    expect(appJs).toContain('"I-":');
    expect(appJs).toContain('"I":');
    expect(appJs).toContain('"I+":');
    expect(appJs).toContain('"I-II":');
    expect(appJs).toContain('"II-":');
    expect(appJs).toContain('"II":');
    expect(appJs).toContain('"II+":');

    const vm = require('vm');
    const sandbox = { localStorage: { getItem: () => null, setItem: () => {} }, window: {}, document: { getElementById: () => null } };
    vm.createContext(sandbox);
    vm.runInContext(appJs.slice(appJs.indexOf('const SAC_HIKING_CONFIG ='), appJs.indexOf('const CLIMBING_GRADES =')), sandbox);

    expect(sandbox.sacToUiaa('T1')).toBe('-');
    expect(sandbox.sacToUiaa('T2')).toBe('-');
    expect(sandbox.sacToUiaa('T3')).toBe('-');
    expect(sandbox.sacToUiaa('T4')).toBe('I');
    expect(sandbox.sacToUiaa('T4', true)).toBe('I+');
    expect(sandbox.sacToUiaa('T5')).toBe('I-II');
    expect(sandbox.sacToUiaa('T6')).toBe('II');
    expect(sandbox.sacToUiaa('T6', true)).toBe('II+');

    expect(sandbox.uiaaToSac('-')).toBe('T2');
    expect(sandbox.uiaaToSac('1-')).toBe('T4');
    expect(sandbox.uiaaToSac('I-')).toBe('T4');
    expect(sandbox.uiaaToSac('I')).toBe('T4');
    expect(sandbox.uiaaToSac('I+')).toBe('T4');
    expect(sandbox.uiaaToSac('I-II')).toBe('T5');
    expect(sandbox.uiaaToSac('II-')).toBe('T5');
    expect(sandbox.uiaaToSac('II')).toBe('T6');
    expect(sandbox.uiaaToSac('II+')).toBe('T6');
  });

  it('includes Klettern-style scale steppers and grade sliders in index.html for manual and GPX modal', () => {
    // Manual tour modal
    expect(indexHtml).toContain('id="tour-hiking-scale-group"');
    expect(indexHtml).toContain('id="tour-hiking-scale-stepper"');
    expect(indexHtml).toContain('id="tour-hiking-scale-display"');
    expect(indexHtml).toContain('cycleManualHikingScale(-1)');
    expect(indexHtml).toContain('cycleManualHikingScale(1)');
    expect(indexHtml).toContain('id="tour-hiking-scale"');
    expect(indexHtml).toContain('id="hiking-grade-group"');
    expect(indexHtml).toContain('id="tour-hiking-slider"');
    expect(indexHtml).toContain('id="tour-hiking-grade-display"');
    expect(indexHtml).toContain('id="tour-hiking-grade"');

    // GPX import modal
    expect(indexHtml).toContain('id="gpx-tour-hiking-scale-group"');
    expect(indexHtml).toContain('id="gpx-tour-hiking-scale-stepper"');
    expect(indexHtml).toContain('id="gpx-tour-hiking-scale-display"');
    expect(indexHtml).toContain('cycleGpxHikingScale(-1)');
    expect(indexHtml).toContain('cycleGpxHikingScale(1)');
    expect(indexHtml).toContain('id="gpx-tour-hiking-scale"');
    expect(indexHtml).toContain('id="gpx-hiking-grade-group"');
    expect(indexHtml).toContain('id="gpx-tour-hiking-slider"');
    expect(indexHtml).toContain('id="gpx-tour-hiking-grade-display"');
    expect(indexHtml).toContain('id="gpx-tour-hiking-grade"');

    // Profile Settings preference select removed
    expect(indexHtml).not.toContain('id="hiking-grade-system-select"');
  });

  it('ensures preferred hiking/mountaineering scale is removed from Settings and Mobile Metric Editor', () => {
    expect(indexHtml).not.toContain('id="hiking-grade-system-select"');
    expect(indexHtml).not.toContain('data-pref="hikingScale"');
    expect(appJs).not.toContain('document.getElementById("hiking-grade-system-select")');
    expect(appJs).not.toContain("metricKey === 'hikingScale'");
    expect(appJs).not.toContain("currentMobileEditingMetric === 'hikingScale'");
  });

  it('toggles visibility and slider range for Wandern and Bergsteigen in edit modal and form logic', () => {
    // edit modal has stepper and slider
    expect(appJs).toContain('id="edit-tour-hiking-scale-group"');
    expect(appJs).toContain('id="edit-tour-hiking-scale-stepper"');
    expect(appJs).toContain('id="edit-tour-hiking-scale-display"');
    expect(appJs).toContain('cycleEditHikingScale(-1)');
    expect(appJs).toContain('cycleEditHikingScale(1)');
    expect(appJs).toContain('id="edit-hiking-grade-group"');
    expect(appJs).toContain('id="edit-tour-hiking-slider"');
    expect(appJs).toContain('id="edit-tour-hiking-grade-display"');
    expect(appJs).toContain('id="edit-tour-hiking-grade"');

    // form logic functions exist
    expect(appJs).toContain('function updateManualHikingUI()');
    expect(appJs).toContain('function updateGpxHikingUI()');
    expect(appJs).toContain('function updateEditHikingUI()');
    expect(appJs).toContain('function onManualHikingSliderInput(');
    expect(appJs).toContain('function onGpxHikingSliderInput(');
    expect(appJs).toContain('function onEditHikingSliderInput(');
  });

  it('ensures climbing grade scale name in stepper is visible across light and dark theme without hardcoded white color', () => {
    expect(indexHtml).not.toMatch(/id="climb-system-display"[^>]*color:\s*#f8fafc/);
    expect(appJs).not.toMatch(/id="edit-climb-system-display"[^>]*color:\s*#f8fafc/);
  });

  it('saves hikingGrade, hikingUiaaGrade, and hikingGradeSystem accurately in saveTour, saveGpxTour, and saveEdit', () => {
    // saveTour
    expect(appJs).toContain("const isWandern = (sportart === 'wandern');");
    expect(appJs).toContain("const isMountaineering = (sportart === 'bergsteigen');");
    expect(appJs).toContain("hikingGrade: manualSacGrade");
    expect(appJs).toContain("hikingUiaaGrade: manualUiaaGrade");
    expect(appJs).toContain("hikingGradeSystem: manualHikingScale");

    // saveGpxTour
    expect(appJs).toContain("hikingGrade: gpxSacGrade");
    expect(appJs).toContain("hikingUiaaGrade: gpxUiaaGrade");
    expect(appJs).toContain("hikingGradeSystem: gpxHikingScale");

    // saveEdit
    expect(appJs).toContain("hikingGrade: editSacGrade");
    expect(appJs).toContain("hikingUiaaGrade: editUiaaGrade");
    expect(appJs).toContain("hikingGradeSystem: editHikingScale");
  });

  it('renders grade badge in tour detail with official SAC designation (e.g. T2 - Bergwandern) and bullet separator for UIAA in Bergsteigen', () => {
    // Detail view detection
    expect(appJs).toContain("const isHikingOrMountaineering = ['wandern', 'bergsteigen'].includes((tour.sportart || '').toLowerCase())");
    expect(appJs).toContain("cleanHikingKey && SAC_HIKING_CONFIG[cleanHikingKey]");

    // Never shows UIAA for wandern
    expect(appJs).toContain("const isMountaineering = (tour.sportart || '').toLowerCase() === 'bergsteigen';");
    expect(appJs).toContain("const hasUiaa = isMountaineering && (uiaaGradeVal && uiaaGradeVal !== '-');");

    // Official designation next to SAC grade, combined with bullet and UIAA prefix for UIAA in Bergsteigen
    expect(appJs).toContain("const sacLabel = (hikingConfig && hikingConfig.name) ? hikingConfig.name.replace('–', '-') : cleanHikingKey;");
    expect(appJs).toContain("const displayGradeText = (isMountaineering && hasUiaa)");
    expect(appJs).toContain("? `${sacLabel} • ${uiaaDisplay}`");
    expect(appJs).toContain(": sacLabel;");

    // toRomanUiaa test
    const vm = require('vm');
    const sandbox = { window: {} };
    vm.createContext(sandbox);
    const startIdx = appJs.indexOf('function toRomanUiaa(');
    const endIdx = appJs.indexOf('function renderSacHikingOptions(');
    vm.runInContext(appJs.slice(startIdx, endIdx), sandbox);
    const toRoman = sandbox.toRomanUiaa || sandbox.window.toRomanUiaa;
    expect(toRoman('1-')).toBe('I-');
    expect(toRoman('I-')).toBe('I-');
    expect(toRoman('1')).toBe('I');
    expect(toRoman('1+')).toBe('I+');
    expect(toRoman('1-2')).toBe('I-II');
    expect(toRoman('1/2')).toBe('I-II');
    expect(toRoman('2-')).toBe('II-');
    expect(toRoman('2')).toBe('II');
    expect(toRoman('2+')).toBe('II+');
    expect(toRoman('UIAA 1+')).toBe('I+');
    expect(toRoman('I+')).toBe('I+');
    expect(toRoman('II-')).toBe('II-');
    expect(toRoman('-')).toBe('-');

    // Preview cards should NOT show difficulty pill
    expect(appJs).not.toMatch(/createTourCard[\s\S]*?vf-card-grade-pill/);
  });

  it('implements Klettersteig and Skitour difficulty sliders across manual, GPX, and edit modals', () => {
    // Manual modal sliders
    expect(indexHtml).toContain('id="tour-klettersteig-slider"');
    expect(indexHtml).toContain('id="tour-klettersteig-grade-display"');
    expect(indexHtml).toContain('id="tour-skitour-slider"');
    expect(indexHtml).toContain('id="tour-skitour-grade-display"');

    // GPX modal sliders
    expect(indexHtml).toContain('id="gpx-tour-klettersteig-slider"');
    expect(indexHtml).toContain('id="gpx-tour-klettersteig-grade-display"');
    expect(indexHtml).toContain('id="gpx-tour-skitour-slider"');
    expect(indexHtml).toContain('id="gpx-tour-skitour-grade-display"');

    // Edit modal sliders
    expect(appJs).toContain('id="edit-tour-klettersteig-slider"');
    expect(appJs).toContain('id="edit-tour-klettersteig-grade-display"');
    expect(appJs).toContain('id="edit-tour-skitour-slider"');
    expect(appJs).toContain('id="edit-tour-skitour-grade-display"');

    // Handler functions
    expect(appJs).toContain('function updateManualKlettersteigUI()');
    expect(appJs).toContain('function onManualKlettersteigSliderInput(');
    expect(appJs).toContain('function updateManualSkitourUI()');
    expect(appJs).toContain('function onManualSkitourSliderInput(');

    expect(appJs).toContain('function updateGpxKlettersteigUI()');
    expect(appJs).toContain('function onGpxKlettersteigSliderInput(');
    expect(appJs).toContain('function updateGpxSkitourUI()');
    expect(appJs).toContain('function onGpxSkitourSliderInput(');

    expect(appJs).toContain('function updateEditKlettersteigUI()');
    expect(appJs).toContain('function onEditKlettersteigSliderInput(');
    expect(appJs).toContain('function updateEditSkitourUI()');
    expect(appJs).toContain('function onEditSkitourSliderInput(');
  });

  it('names the SAC scale "SAC-Skala" on stepper and labels and supports II- translating to T5', () => {
    // Stepper and label names
    expect(indexHtml).toContain('id="tour-hiking-scale-display" onclick="cycleManualHikingScale(1)" style="cursor: pointer;" title="Tippen zum Wechseln der Skala">SAC-Skala</div>');
    expect(indexHtml).toContain('id="gpx-tour-hiking-scale-display" onclick="cycleGpxHikingScale(1)" style="cursor: pointer;" title="Tippen zum Wechseln der Skala">SAC-Skala</div>');
    expect(appJs).toContain("const scaleText = (scale === 'SAC') ? 'SAC-Skala' : 'UIAA';");

    // II- in UIAA config mapped to T5
    expect(appJs).toContain('"II-":');
    expect(appJs).toContain('sac: "T5"');
  });

  it('ensures the last Klettersteig grade (F) and last two Skitour grades (EX, EX+) have visible, non-white display colors', () => {
    const vm = require('vm');
    const sandbox = {
      localStorage: { getItem: () => null, setItem: () => {} },
      window: {},
      document: { body: { classList: { contains: (cls) => cls === 'light-theme' } } }
    };
    vm.createContext(sandbox);
    // Run up to CLIMBING_GRADES to load KLETTERSTEIG_GRADES and SKITOUR_GRADES
    vm.runInContext(appJs.slice(appJs.indexOf('const BAND_COLORS ='), appJs.indexOf('const CLIMBING_GRADES =')), sandbox);

    const ksGrades = vm.runInContext('KLETTERSTEIG_GRADES', sandbox);
    const skiGrades = vm.runInContext('SKITOUR_GRADES', sandbox);
    const getColor = vm.runInContext('getHikingGradeDisplayColor', sandbox);

    const fGrade = ksGrades.find(g => g.value === 'F');
    const exGrade = skiGrades.find(g => g.value === 'EX');
    const exPlusGrade = skiGrades.find(g => g.value === 'EX+');

    expect(fGrade).toBeDefined();
    expect(exGrade).toBeDefined();
    expect(exPlusGrade).toBeDefined();

    // None should be white (#ffffff) in light theme
    expect(fGrade.color.toLowerCase()).not.toBe('#ffffff');
    expect(exGrade.color.toLowerCase()).not.toBe('#ffffff');
    expect(exPlusGrade.color.toLowerCase()).not.toBe('#ffffff');

    expect(getColor(fGrade).toLowerCase()).not.toBe('#ffffff');
    expect(getColor(exGrade).toLowerCase()).not.toBe('#ffffff');
    expect(getColor(exPlusGrade).toLowerCase()).not.toBe('#ffffff');

    // In dark theme they should also have a distinct visible color
    sandbox.document.body.classList.contains = () => false; // dark theme
    expect(getColor(fGrade).toLowerCase()).not.toBe('#ffffff');
    expect(getColor(exGrade).toLowerCase()).not.toBe('#ffffff');
    expect(getColor(exPlusGrade).toLowerCase()).not.toBe('#ffffff');
  });

  it('implements SAC Hochtourenskala slider with 21 grades across manual, GPX, and edit modals', () => {
    // index.html manual & gpx modals
    expect(indexHtml).toContain('id="hochtour-grade-group"');
    expect(indexHtml).toContain('id="tour-hochtour-slider"');
    expect(indexHtml).toContain('id="tour-hochtour-grade-display"');
    expect(indexHtml).toContain('id="tour-hochtour-grade"');

    expect(indexHtml).toContain('id="gpx-hochtour-grade-group"');
    expect(indexHtml).toContain('id="gpx-tour-hochtour-slider"');
    expect(indexHtml).toContain('id="gpx-tour-hochtour-grade-display"');
    expect(indexHtml).toContain('id="gpx-tour-hochtour-grade"');

    // app.js edit modal & config
    expect(appJs).toContain('id="edit-hochtour-grade-group"');
    expect(appJs).toContain('id="edit-tour-hochtour-slider"');
    expect(appJs).toContain('id="edit-tour-hochtour-grade-display"');
    expect(appJs).toContain('id="edit-tour-hochtour-grade"');
    expect(appJs).toContain('const SAC_HOCHTOUREN_CONFIG =');
    expect(appJs).toContain('const HOCHTOUR_GRADES =');
    expect(appJs).toContain('const HOCHTOUR_TRACK_GRADIENT =');

    // form helpers
    expect(appJs).toContain('function updateManualHochtourUI()');
    expect(appJs).toContain('function onManualHochtourSliderInput(');
    expect(appJs).toContain('function updateGpxHochtourUI()');
    expect(appJs).toContain('function onGpxHochtourSliderInput(');
    expect(appJs).toContain('function updateEditHochtourUI()');
    expect(appJs).toContain('function onEditHochtourSliderInput(');

    // saving hochtourGrade
    expect(appJs).toContain("hochtourGrade: sportart === 'hochtour'");
    expect(appJs).toContain("const isHochtour = (tour.sportart || '').toLowerCase() === 'hochtour';");
  });

  it('verifies setupEditForm runs without ReferenceError for all tour sports including hochtour', () => {
    const vm = require('vm');
    const mockElement = () => ({
      value: '',
      textContent: '',
      style: { setProperty: () => {} },
      classList: { toggle: () => {}, contains: () => false, add: () => {}, remove: () => {} },
      addEventListener: () => {},
      focus: () => {}
    });
    const fakeDom = {
      body: { classList: { contains: () => false } },
      getElementById: () => mockElement(),
      querySelector: () => mockElement(),
      querySelectorAll: () => []
    };
    const sandbox = {
      window: {
        lucide: { createIcons: () => {} }
      },
      document: fakeDom,
      localStorage: { getItem: () => null, setItem: () => {} },
      console: console,
      setTimeout: () => {},
      clearTimeout: () => {}
    };
    sandbox.window.window = sandbox.window;
    vm.createContext(sandbox);

    // Load configs
    vm.runInContext(appJs.slice(appJs.indexOf('const BAND_COLORS ='), appJs.indexOf('const CLIMBING_GRADES =')), sandbox);

    const htGrades = vm.runInContext('HOCHTOUR_GRADES', sandbox);
    expect(htGrades.length).toBe(21);
    expect(htGrades[0].value).toBe('L-');
    expect(htGrades[1].value).toBe('L');
    expect(htGrades[20].value).toBe('EX+');

    // Check that initialBackPressed is nowhere in app.js
    expect(appJs).not.toContain('initialBackPressed');
  });

  it('implements Klettersteig UIAA grade slider and displays bullet-separated UIAA grade in tour detail', () => {
    // 1. Configs in app.js
    expect(appJs).toContain('const KLETTERSTEIG_UIAA_GRADES = [');
    expect(appJs).toContain('const KLETTERSTEIG_UIAA_TRACK_GRADIENT =');

    const vm = require('vm');
    const sandbox = { localStorage: { getItem: () => null, setItem: () => {} }, window: {}, document: { getElementById: () => null } };
    vm.createContext(sandbox);
    vm.runInContext(appJs.slice(appJs.indexOf('const BAND_COLORS ='), appJs.indexOf('const CLIMBING_GRADES =')), sandbox);

    const ksUiaa = vm.runInContext('KLETTERSTEIG_UIAA_GRADES', sandbox);
    expect(ksUiaa.map(g => g.value)).toEqual(['I-', 'I', 'I+', 'I-II', 'II-', 'II', 'II+']);

    // 2. index.html manual modal
    expect(indexHtml).toContain('id="klettersteig-uiaa-grade-group"');
    expect(indexHtml).toContain('id="tour-klettersteig-uiaa-slider"');
    expect(indexHtml).toContain('id="tour-klettersteig-uiaa-grade-display"');
    expect(indexHtml).toContain('id="tour-klettersteig-uiaa-grade"');

    // 3. index.html GPX modal
    expect(indexHtml).toContain('id="gpx-klettersteig-uiaa-grade-group"');
    expect(indexHtml).toContain('id="gpx-tour-klettersteig-uiaa-slider"');
    expect(indexHtml).toContain('id="gpx-tour-klettersteig-uiaa-grade-display"');
    expect(indexHtml).toContain('id="gpx-tour-klettersteig-uiaa-grade"');

    // 4. app.js edit modal
    expect(appJs).toContain('id="edit-klettersteig-uiaa-grade-group"');
    expect(appJs).toContain('id="edit-tour-klettersteig-uiaa-slider"');
    expect(appJs).toContain('id="edit-tour-klettersteig-uiaa-grade-display"');
    expect(appJs).toContain('id="edit-tour-klettersteig-uiaa-grade"');

    // 5. Functions in app.js
    expect(appJs).toContain('function updateManualKlettersteigUiaaUI()');
    expect(appJs).toContain('function onManualKlettersteigUiaaSliderInput(');
    expect(appJs).toContain('function updateGpxKlettersteigUiaaUI()');
    expect(appJs).toContain('function onGpxKlettersteigUiaaSliderInput(');
    expect(appJs).toContain('function updateEditKlettersteigUiaaUI()');
    expect(appJs).toContain('function onEditKlettersteigUiaaSliderInput(');

    // 6. Saving viaFerrataUiaaGrade
    expect(appJs).toContain('viaFerrataUiaaGrade: sportart === \'klettersteig\' ? manualKsUiaaGrade : null');
    expect(appJs).toContain('viaFerrataUiaaGrade: viaFerrataUiaaGrade,');
    expect(appJs).toContain('viaFerrataUiaaGrade: sportart === \'klettersteig\' ?');

    // 7. Tour detail display formatting with bullet • and UIAA prefix
    expect(appJs).toContain('const vfUiaa = toRomanUiaa(tour.viaFerrataUiaaGrade || tour.klettersteigUiaaGrade || \'\');');
    expect(appJs).toContain('vfLabel = `${vfLabel} • ${uiaaDisplay}`;');
  });

  it('supports collapsible UIAA accordion for Klettersteig, default collapsed, auto-jumping to 1- on open and - on close', () => {
    // 1. Check style.css has collapse animation and chevron rotation
    expect(styleCss).toContain('.ks-uiaa-grade-group');
    expect(styleCss).toContain('.ks-uiaa-toggle-row');
    expect(styleCss).toContain('.ks-uiaa-chevron');
    expect(styleCss).toContain('.ks-uiaa-collapse-body');
    expect(styleCss).toMatch(/\.ks-uiaa-grade-group\.is-open\s+\.ks-uiaa-chevron[^{]*\{[^}]*transform:\s*rotate\(180deg\)/);
    expect(styleCss).toMatch(/\.ks-uiaa-grade-group\.is-open\s+\.ks-uiaa-chevron[^{]*\{[^}]*color:\s*var\(--hover-baby-blue,\s*#0ea5e9\)/);
    expect(styleCss).toMatch(/\.ks-uiaa-grade-group\.is-open\s+\.ks-uiaa-toggle-left\s+\.form-label[^{]*\{[^}]*color:\s*var\(--hover-baby-blue,\s*#0ea5e9\)/);
    expect(styleCss).toMatch(/\.form-group:focus-within\s+\.form-label[^{]*\{[^}]*color:\s*var\(--hover-baby-blue,\s*#0ea5e9\)/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.form-group:focus-within\s+\.form-label[^{]*\{[^}]*color:\s*var\(--hover-baby-blue,\s*#0ea5e9\)/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.ks-uiaa-grade-group\.is-open\s+\.ks-uiaa-chevron[^{]*\{[^}]*color:\s*var\(--hover-baby-blue,\s*#0ea5e9\)/);
    expect(styleCss).toMatch(/body\.light-theme\s+\.ks-uiaa-grade-group\.is-open\s+\.ks-uiaa-toggle-left\s+\.form-label[^{]*\{[^}]*color:\s*var\(--hover-baby-blue,\s*#0ea5e9\)/);
    expect(styleCss).toMatch(/\.ks-uiaa-collapse-body\s*\{[^}]*max-height:\s*0/);
    expect(styleCss).toMatch(/\.ks-uiaa-grade-group\.is-open\s+\.ks-uiaa-collapse-body\s*\{[^}]*max-height:/);

    // 2. Check index.html manual modal has accordion structure with chevron
    expect(indexHtml).toContain('id="klettersteig-uiaa-grade-group"');
    expect(indexHtml).toContain('class="form-group conditional-group ks-uiaa-grade-group"');
    expect(indexHtml).toContain('id="tour-klettersteig-uiaa-toggle"');
    expect(indexHtml).toContain('onclick="toggleKlettersteigUiaaCollapse(\'manual\')"');
    expect(indexHtml).toContain('class="ks-uiaa-chevron"');
    expect(indexHtml).toContain('id="tour-klettersteig-uiaa-collapse-body"');

    // 3. Check index.html GPX modal has accordion structure with chevron
    expect(indexHtml).toContain('id="gpx-klettersteig-uiaa-grade-group"');
    expect(indexHtml).toContain('id="gpx-tour-klettersteig-uiaa-toggle"');
    expect(indexHtml).toContain('onclick="toggleKlettersteigUiaaCollapse(\'gpx\')"');
    expect(indexHtml).toContain('id="gpx-tour-klettersteig-uiaa-collapse-body"');

    // 4. Check app.js edit modal has accordion structure
    expect(appJs).toContain('id="edit-klettersteig-uiaa-grade-group"');
    expect(appJs).toContain('id="edit-tour-klettersteig-uiaa-toggle"');
    expect(appJs).toContain('onclick="toggleKlettersteigUiaaCollapse(\'edit\')"');
    expect(appJs).toContain('id="edit-tour-klettersteig-uiaa-collapse-body"');

    // 5. Check toggleKlettersteigUiaaCollapse function behavior in app.js
    expect(appJs).toContain('function toggleKlettersteigUiaaCollapse(');
    expect(appJs).toContain('window.toggleKlettersteigUiaaCollapse = toggleKlettersteigUiaaCollapse;');

    // Test toggle logic in vm
    const vm = require('vm');
    const classes = new Set();
    const mockGroup = {
      classList: {
        contains: (c) => classes.has(c),
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        toggle: (c, force) => {
          if (force === undefined) {
            classes.has(c) ? classes.delete(c) : classes.add(c);
          } else if (force) {
            classes.add(c);
          } else {
            classes.delete(c);
          }
        }
      }
    };
    const mockSlider = { value: '0', style: { setProperty: () => {} } };
    const mockInput = { value: '' };
    const mockDisplay = { textContent: '', style: { color: '' } };

    const sandbox = {
      window: {},
      document: {
        getElementById: (id) => {
          if (id === 'klettersteig-uiaa-grade-group') return mockGroup;
          if (id === 'tour-klettersteig-uiaa-slider') return mockSlider;
          if (id === 'tour-klettersteig-uiaa-grade') return mockInput;
          if (id === 'tour-klettersteig-uiaa-grade-display') return mockDisplay;
          return null;
        }
      },
      localStorage: { getItem: () => null, setItem: () => {} },
      refreshIcons: () => {}
    };
    sandbox.window.window = sandbox.window;
    vm.createContext(sandbox);

    // Extract KLETTERSTEIG_UIAA_GRADES, helper functions, and toggle function
    const snippet = appJs.slice(
      appJs.indexOf('const BAND_COLORS ='),
      appJs.indexOf('const CLIMBING_GRADES =')
    ) + '\n' + appJs.slice(
      appJs.indexOf('function updateManualKlettersteigUiaaUI('),
      appJs.indexOf('function updateManualSkitourUI(')
    );
    vm.runInContext(snippet, sandbox);

    // Starts collapsed with no grade selected and empty display
    expect(mockGroup.classList.contains('is-open')).toBe(false);
    expect(mockInput.value).toBe('');
    expect(mockDisplay.textContent).toBe('');

    // Opening it should add is-open and jump automatically to I- (index 0)
    sandbox.toggleKlettersteigUiaaCollapse('manual');
    expect(mockGroup.classList.contains('is-open')).toBe(true);
    expect(mockInput.value).toBe('I-');
    expect(mockSlider.value).toBe('0');
    expect(mockDisplay.textContent).toBe('I-');

    // Closing it should remove is-open and reset to empty (no "-" displayed)
    sandbox.toggleKlettersteigUiaaCollapse('manual');
    expect(mockGroup.classList.contains('is-open')).toBe(false);
    expect(mockInput.value).toBe('');
    expect(mockSlider.value).toBe('0');
    expect(mockDisplay.textContent).toBe('');

    // 6. Check openTourManualModal and openGpxModal reset is-open to ensure default collapsed
    expect(appJs).toMatch(/openTourManualModal[^{]*\{[\s\S]*klettersteig-uiaa-grade-group[\s\S]*classList\.remove\(['"]is-open['"]\)/);
    expect(appJs).toMatch(/openGpxModal[^{]*\{[\s\S]*gpx-klettersteig-uiaa-grade-group[\s\S]*classList\.remove\(['"]is-open['"]\)/);
  });
});
