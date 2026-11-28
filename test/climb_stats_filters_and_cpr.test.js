import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const Grades = require('../grades.js');

const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

function extractJsFunction(source, name) {
  const startMatch = source.match(new RegExp(`(?:async\\s+)?function\\s+${name}\\s*\\(`));
  if (!startMatch) throw new Error(`Function ${name} not found`);
  const startIdx = startMatch.index;
  const braceIdx = source.indexOf('{', startIdx);
  let depth = 0;
  for (let i = braceIdx; i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(startIdx, i + 1);
    }
  }
  throw new Error(`Could not find end of ${name}`);
}

function getSelectOptions(html, selectId) {
  const selectMatch = html.match(new RegExp(`<select[^>]*id="${selectId}"[^>]*>([\\s\\S]*?)<\\/select>`));
  if (!selectMatch) return [];
  const opts = [];
  const optRegex = /<option\s+value="([^"]*)"[^>]*>([^<]*)<\/option>/g;
  let m;
  while ((m = optRegex.exec(selectMatch[1])) !== null) {
    opts.push({ value: m[1], label: m[2].trim() });
  }
  return opts;
}

function buildCprTestEnv() {
  const today = new Date().toISOString().split('T')[0];
  const gridEl = { innerHTML: '' };
  const cprConstsMatch = appJs.match(/const CPR_TYPES = \[[\s\S]*?const CPR_WINDOW_DAYS = \d+;/);
  if (!cprConstsMatch) throw new Error('CPR constants block not found');

  const code = `
    let currentClimbingGradeSystem = 'UIAA';
    let currentBoulderGradeSystem = 'FB';
    function refreshIcons() {}
    function escapeHtml(s) { return String(s || ''); }
    function getClimbingGradeDisplay(entry) { return Grades.formatGrade(entry, false); }
    function formatBegehung(e) { return [e.begehung, e.subBegehung].filter(Boolean).join(' '); }
    ${extractJsFunction(appJs, 'isClimbSubtypeBoulder')}
    ${extractJsFunction(appJs, 'isAlpineClimbSubtype')}
    ${extractJsFunction(appJs, 'getClimbDisplaySubtype')}
    ${cprConstsMatch[0]}
    ${extractJsFunction(appJs, 'matchesCprFilter')}
    ${extractJsFunction(appJs, 'getCprStyleAdjust')}
    ${extractJsFunction(appJs, 'calculateCPR')}
    ${extractJsFunction(appJs, 'renderCPRSection')}
    (() => ({ calculateCPR, renderCPRSection, matchesCprFilter, cprSubFilters, gridEl: document.getElementById('cpr-grid'), today: ${JSON.stringify(today)} }))();
  `;

  const sandbox = {
    Grades,
    window: {},
    document: {
      getElementById: (id) => (id === 'cpr-grid' ? gridEl : null)
    },
    getStoredEntries: async () => []
  };
  sandbox.window = sandbox;
  return vm.runInNewContext(code, sandbox);
}

describe('Climb statistics chart filters & CPR per subtype', () => {
  it('diff-chart-filter includes only Alle Kletterarten and the 7 climb subtypes (no super-types)', () => {
    const opts = getSelectOptions(indexHtml, 'diff-chart-filter');
    expect(opts.map(o => o.value)).toEqual([
      'all',
      'Hallenklettern',
      'Hallenbouldern',
      'Felsklettern',
      'Felsbouldern',
      'Plaisirklettern',
      'Trad-Klettern',
      'Technisches Klettern'
    ]);
    expect(opts.map(o => o.value)).not.toContain('Indoorklettern');
    expect(opts.map(o => o.value)).not.toContain('Outdoorklettern');
    expect(opts.map(o => o.value)).not.toContain('Alpinklettern');
  });

  it('prog-chart-filter includes only the 7 climb subtypes (no Alle Kletterarten and no super-types)', () => {
    const opts = getSelectOptions(indexHtml, 'prog-chart-filter');
    expect(opts.map(o => o.value)).toEqual([
      'Hallenklettern',
      'Hallenbouldern',
      'Felsklettern',
      'Felsbouldern',
      'Plaisirklettern',
      'Trad-Klettern',
      'Technisches Klettern'
    ]);
    expect(opts.map(o => o.value)).not.toContain('all');
    expect(opts.map(o => o.value)).not.toContain('Indoorklettern');
    expect(opts.map(o => o.value)).not.toContain('Outdoorklettern');
    expect(opts.map(o => o.value)).not.toContain('Alpinklettern');
  });

  it('calculates CPR strictly for Hallenklettern, Felsklettern, Alpinklettern (Gesamt/subtypes), and Bouldern (Gesamt/Hallenbouldern/Felsbouldern)', () => {
    const env = buildCprTestEnv();
    const d = env.today;
    const entries = [
      { id: 1, date: d, kletterart: 'Indoorklettern', subType: 'Hallenklettern', routeName: 'Indoor Route', original_system: 'UIAA', original_grade: '7', begehung: 'Vorstieg', subBegehung: 'Onsight' },
      { id: 2, date: d, kletterart: 'Indoorklettern', subType: 'Hallenbouldern', routeName: 'Indoor Boulder', original_system: 'FB', original_grade: '6b', begehung: 'Bouldern', subBegehung: 'Flash' },
      { id: 3, date: d, kletterart: 'Outdoorklettern', subType: 'Felsklettern', routeName: 'Fels Route', original_system: 'UIAA', original_grade: '7+', begehung: 'Vorstieg', subBegehung: 'Redpoint' },
      { id: 4, date: d, kletterart: 'Outdoorklettern', subType: 'Felsbouldern', routeName: 'Fels Boulder', original_system: 'FB', original_grade: '6c', begehung: 'Bouldern', subBegehung: 'Onsight' },
      { id: 5, date: d, kletterart: 'Alpinklettern', subType: 'Plaisirklettern', routeName: 'Plaisir', original_system: 'UIAA', original_grade: '5+', begehung: 'Vorstieg', subBegehung: 'Onsight' },
      { id: 6, date: d, kletterart: 'Alpinklettern', subType: 'Trad-Klettern', routeName: 'Trad Route', original_system: 'UIAA', original_grade: '6-', begehung: 'Wechsel', subBegehung: 'Onsight' },
      { id: 7, date: d, kletterart: 'Alpinklettern', subType: 'Technisches Klettern', routeName: 'Tech Route', original_system: 'UIAA', original_grade: '6+', begehung: 'Vorstieg', subBegehung: 'Go' }
    ];

    // Hallenklettern: ONLY Hallenklettern (excludes Hallenbouldern)
    const cprHalle = env.calculateCPR(entries, 'Hallenklettern', new Date());
    expect(cprHalle).not.toBeNull();
    expect(cprHalle.count).toBe(1);
    expect(cprHalle.top[0].entry.routeName).toBe('Indoor Route');

    // Felsklettern: ONLY Felsklettern (excludes Felsbouldern)
    const cprFels = env.calculateCPR(entries, 'Felsklettern', new Date());
    expect(cprFels).not.toBeNull();
    expect(cprFels.count).toBe(1);
    expect(cprFels.top[0].entry.routeName).toBe('Fels Route');

    // Alpinklettern: Gesamt (3) + Plaisirklettern (1) + Trad-Klettern (1) + Technisches Klettern (1)
    expect(env.calculateCPR(entries, 'Alpinklettern', new Date(), 'all').count).toBe(3);
    expect(env.calculateCPR(entries, 'Alpinklettern', new Date(), 'Plaisirklettern').top[0].entry.routeName).toBe('Plaisir');
    expect(env.calculateCPR(entries, 'Alpinklettern', new Date(), 'Trad-Klettern').top[0].entry.routeName).toBe('Trad Route');
    expect(env.calculateCPR(entries, 'Alpinklettern', new Date(), 'Technisches Klettern').top[0].entry.routeName).toBe('Tech Route');

    // Bouldern: Gesamt (2) + Hallenbouldern (1) + Felsbouldern (1)
    expect(env.calculateCPR(entries, 'Bouldern', new Date(), 'all').count).toBe(2);
    expect(env.calculateCPR(entries, 'Bouldern', new Date(), 'Hallenbouldern').top[0].entry.routeName).toBe('Indoor Boulder');
    expect(env.calculateCPR(entries, 'Bouldern', new Date(), 'Felsbouldern').top[0].entry.routeName).toBe('Fels Boulder');

    // Render check: dropdowns only on Alpinklettern & Bouldern, NO subcount so all 4 cards align
    env.renderCPRSection(entries);
    expect(env.gridEl.innerHTML).not.toContain('id="cpr-filter-hallenklettern"');
    expect(env.gridEl.innerHTML).not.toContain('id="cpr-filter-felsklettern"');
    expect(env.gridEl.innerHTML).toContain('id="cpr-filter-alpinklettern"');
    expect(env.gridEl.innerHTML).toContain('id="cpr-filter-bouldern"');
    expect(env.gridEl.innerHTML).toContain('cpr-card-count');
    expect(env.gridEl.innerHTML).not.toContain('cpr-card-subcount');
    expect(env.gridEl.innerHTML).toContain('Indoor Route');
    expect(env.gridEl.innerHTML).toContain('Fels Route');
    expect(env.gridEl.innerHTML).toContain('Fels Boulder');
  });

  it('auto-sizes compact statistics dropdowns tightly around their selected label and chevron', () => {
    expect(styleCss).toMatch(/\.chart-filter-select\s*\{[^}]*field-sizing:\s*content/);
    expect(styleCss).toMatch(/\.stat-timeframe-select\s*\{[^}]*field-sizing:\s*content/);
    expect(styleCss).toMatch(/\.sportdex-suggestions-menu\.sportdex-select-menu\s*\{[^}]*min-width:\s*108px/);
    expect(styleCss).toMatch(/\.sportdex-suggestions-menu\.sportdex-select-menu\s+\.sportdex-suggestion-item\s*\{[^}]*min-height:\s*28px[^}]*font-size:\s*12\.5px/s);
    expect(appJs).toContain('function autoSizeCompactSelect(selectEl)');
    expect(appJs).toContain('function autoSizeAllStatSelects()');
    expect(appJs).toContain('function openCustomSelectMenu(selectEl)');
  });

  it('allows selecting Wechsel directly for Alpinklettern and all its subtypes, and opens custom select popover matching suggestions style', () => {
    const createFn = extractJsFunction(appJs, 'getCreateAvailableBegehungen');
    const isBoulderFn = extractJsFunction(appJs, 'isClimbSubtypeBoulder');
    const isAlpineFn = extractJsFunction(appJs, 'isAlpineClimbSubtype');

    const sandbox = {
      document: {
        getElementById: (id) => (id === 'kletterart-select' ? { value: 'Alpinklettern' } : null)
      }
    };
    const res = vm.runInNewContext(`
      ${isBoulderFn}
      ${isAlpineFn}
      ${createFn}
      ({
        alpin: getCreateAvailableBegehungen('Alpinklettern'),
        plaisir: getCreateAvailableBegehungen('Plaisirklettern'),
        trad: getCreateAvailableBegehungen('Trad-Klettern'),
        tech: getCreateAvailableBegehungen('Technisches Klettern')
      });
    `, sandbox);

    expect(res.alpin).toEqual(['Vorstieg', 'Nachstieg', 'Wechsel']);
    expect(res.plaisir).toEqual(['Vorstieg', 'Nachstieg', 'Wechsel']);
    expect(res.trad).toEqual(['Vorstieg', 'Nachstieg', 'Wechsel']);
    expect(res.tech).toEqual(['Vorstieg', 'Nachstieg', 'Wechsel']);
    expect(appJs).toContain('getActiveCreateBegehungArt');

    // Verify custom select popover renders .sportdex-suggestions-menu & .sportdex-suggestion-item
    const appended = [];
    const selectEl = {
      value: 'all',
      options: [
        { value: 'all', textContent: 'Gesamt', disabled: false },
        { value: 'Plaisirklettern', textContent: 'Plaisirklettern', disabled: false }
      ],
      selectedIndex: 0,
      style: {},
      dispatched: [],
      getBoundingClientRect: () => ({ top: 100, bottom: 130, left: 200, right: 270, width: 70, height: 30 }),
      dispatchEvent(ev) { this.dispatched.push(ev.type); }
    };
    const menuItems = [];
    const fakeMenu = {
      className: '',
      _html: '',
      style: {},
      classList: {
        _s: new Set(),
        add(c) { this._s.add(c); },
        remove(c) { this._s.delete(c); },
        contains(c) { return this._s.has(c); }
      },
      setAttribute() {},
      addEventListener() {},
      set innerHTML(v) {
        this._html = v;
        menuItems.length = 0;
        const rx = /data-value="([^"]*)"/g;
        let m;
        while ((m = rx.exec(v)) !== null) {
          const val = m[1];
          const item = {
            dataset: { value: val },
            handlers: {},
            addEventListener(evt, fn) { this.handlers[evt] = fn; },
            click() { if (this.handlers.click) this.handlers.click({ preventDefault() {}, stopPropagation() {} }); }
          };
          menuItems.push(item);
        }
      },
      get innerHTML() { return this._html; },
      querySelectorAll: () => menuItems
    };
    const selectSandbox = {
      window: { innerHeight: 800, innerWidth: 1200 },
      document: {
        createElement: () => fakeMenu,
        body: { appendChild: (el) => appended.push(el) },
        addEventListener: () => {}
      },
      Event: class { constructor(t) { this.type = t; } },
      escapeHtml: (s) => String(s),
      hideSuggestionsMenu: () => {},
      autoSizeCompactSelect: () => {}
    };
    selectSandbox.window.document = selectSandbox.document;
    const customMenuCode = `
      const CUSTOM_SELECT_SELECTOR = '.stat-timeframe-select, .chart-filter-select, .mobile-top-select';
      let customSelectMenuEl = null;
      let activeCustomSelectEl = null;
      let customSelectTouchStartX = 0;
      let customSelectTouchStartY = 0;
      let customSelectTouchScrolling = false;
      ${extractJsFunction(appJs, 'getCustomSelectMenu')}
      ${extractJsFunction(appJs, 'updateCustomSelectMenuPosition')}
      ${extractJsFunction(appJs, 'hideCustomSelectMenu')}
      ${extractJsFunction(appJs, 'openCustomSelectMenu')}
      ({ openCustomSelectMenu, hideCustomSelectMenu });
    `;
    const menuApi = vm.runInNewContext(customMenuCode, selectSandbox);
    menuApi.openCustomSelectMenu(selectEl);
    expect(fakeMenu.className).toContain('sportdex-suggestions-menu');
    expect(fakeMenu.className).toContain('sportdex-select-menu');
    expect(fakeMenu.classList.contains('active')).toBe(true);
    expect(fakeMenu.innerHTML).toContain('sportdex-suggestion-item highlighted');
    expect(menuItems.length).toBe(2);

    menuItems[1].click();
    expect(selectEl.value).toBe('Plaisirklettern');
    expect(selectEl.dispatched).toEqual(['change']);
    expect(fakeMenu.classList.contains('active')).toBe(false);
  });

  it('prevents Trash-Entry-Penalty and duplicate route farming in CPR scoring', () => {
    const env = buildCprTestEnv();
    const todayMs = Date.now();
    const fmt = (daysAgo) => new Date(todayMs - daysAgo * 86400000).toISOString().split('T')[0];

    const baseEntries = [
      { id: 1, date: fmt(120), kletterart: 'Felsklettern', subType: 'Felsklettern', routeName: 'Route A', original_system: 'UIAA', original_grade: '8-', begehung: 'Vorstieg', subBegehung: 'Redpoint' },
      { id: 2, date: fmt(100), kletterart: 'Felsklettern', subType: 'Felsklettern', routeName: 'Route B', original_system: 'UIAA', original_grade: '8-', begehung: 'Vorstieg', subBegehung: 'Redpoint' },
      { id: 3, date: fmt(90), kletterart: 'Felsklettern', subType: 'Felsklettern', routeName: 'Route C', original_system: 'UIAA', original_grade: '8-', begehung: 'Vorstieg', subBegehung: 'Redpoint' },
      { id: 4, date: fmt(60), kletterart: 'Felsklettern', subType: 'Felsklettern', routeName: 'Route D', original_system: 'UIAA', original_grade: '8-', begehung: 'Vorstieg', subBegehung: 'Redpoint' },
      { id: 5, date: fmt(30), kletterart: 'Felsklettern', subType: 'Felsklettern', routeName: 'Route E', original_system: 'UIAA', original_grade: '8-', begehung: 'Vorstieg', subBegehung: 'Redpoint' }
    ];
    const before = env.calculateCPR(baseEntries, 'Felsklettern', new Date());

    const withEasyAndDupes = [
      ...baseEntries,
      { id: 6, date: fmt(1), kletterart: 'Felsklettern', subType: 'Felsklettern', routeName: 'Aufwärmer', original_system: 'UIAA', original_grade: '6-', begehung: 'Vorstieg', subBegehung: 'Onsight' },
      { id: 7, date: fmt(2), kletterart: 'Felsklettern', subType: 'Felsklettern', routeName: 'Route A', original_system: 'UIAA', original_grade: '7+', begehung: 'Vorstieg', subBegehung: 'Redpoint' }
    ];
    const after = env.calculateCPR(withEasyAndDupes, 'Felsklettern', new Date());
    expect(after.index).toBeCloseTo(before.index, 4);
    expect(after.count).toBe(6);
  });
});
