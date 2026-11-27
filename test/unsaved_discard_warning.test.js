import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
const styleCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

function extractJsFunction(source, name) {
  const startMatch = source.match(new RegExp(`(?:async\\s+)?function\\s+${name}\\s*\\(`));
  if (!startMatch) throw new Error(`Function ${name} not found`);
  const startIdx = startMatch.index;
  let braceIdx = source.indexOf('{', startIdx);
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

function createFakeEl(id, initialVal = '') {
  const classes = new Set();
  return {
    id,
    value: initialVal,
    textContent: '',
    innerHTML: '',
    placeholder: '',
    style: {
      setProperty() {},
      removeProperty() {}
    },
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      contains: (c) => classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) classes.add(c);
        else classes.delete(c);
      }
    },
    closest: () => null,
    addEventListener: () => {}
  };
}

function buildDiscardTestEnv() {
  const els = new Map();
  const getEl = (id, init = '') => {
    if (!els.has(id)) els.set(id, createFakeEl(id, init));
    return els.get(id);
  };

  // Pre-seed modal and input elements
  [
    ['climb-manual-modal', ''],
    ['tour-manual-modal', ''],
    ['gpx-modal', ''],
    ['unsaved-discard-modal', ''],
    ['unsaved-discard-message', ''],
    ['kletterart-select', 'Indoorklettern'],
    ['entry-date', '2026-11-25'],
    ['location-input', ''],
    ['climb-pitches', '1'],
    ['climb-total-length', ''],
    ['partner-input', 'Alleine'],
    ['route-name', ''],
    ['climb-subtype-select', 'Hallenklettern'],
    ['climb-selected-system', 'UIAA'],
    ['slider-uiaa', '0'],
    ['climb-attempts-count', '2'],
    ['boulder-attempts-count', '2'],
    ['climb-hang-count', '1'],
    ['remark-input', ''],
    ['climb-route-length', ''],
    ['climb-route-exen', ''],
    ['tour-name', ''],
    ['tour-sportart', 'wandern'],
    ['tour-klettersteig-grade', 'A'],
    ['tour-klettersteig-uiaa-grade', ''],
    ['klettersteig-uiaa-grade-group', ''],
    ['tour-skitour-grade', 'L-'],
    ['tour-hochtour-grade', 'L-'],
    ['tour-hiking-scale', 'SAC'],
    ['tour-hiking-grade', 'T1'],
    ['tour-date', '2026-11-25'],
    ['tour-start', ''],
    ['tour-mountain', ''],
    ['tour-gipfel', ''],
    ['tour-temp', '0'],
    ['tour-begleitung', 'Alleine'],
    ['tour-einkehr', ''],
    ['tour-bemerkungen', ''],
    ['tour-dist', ''],
    ['tour-dauer-h', ''],
    ['tour-dauer-m', ''],
    ['tour-dauer-s', ''],
    ['tour-aufstieg', ''],
    ['tour-abstieg', ''],
    ['tour-hoechster', ''],
    ['tour-niedrigster', ''],
    ['tour-puls', ''],
    ['tour-avg-puls', ''],
    ['tour-max-speed', ''],
    ['tour-vo2max', ''],
    ['gpx-tour-name', 'Herbstrunde'],
    ['gpx-tour-sportart', 'wandern'],
    ['gpx-tour-klettersteig-grade', 'A'],
    ['gpx-tour-klettersteig-uiaa-grade', ''],
    ['gpx-klettersteig-uiaa-grade-group', ''],
    ['gpx-tour-skitour-grade', 'L'],
    ['gpx-tour-hochtour-grade', 'L'],
    ['gpx-tour-hiking-scale', 'SAC'],
    ['gpx-tour-hiking-grade', 'T2'],
    ['gpx-tour-vo2max', ''],
    ['gpx-tour-start', ''],
    ['gpx-tour-mountain', ''],
    ['gpx-tour-gipfel', ''],
    ['gpx-tour-begleitung', 'Alleine'],
    ['gpx-tour-einkehr', ''],
    ['gpx-tour-bemerkungen', ''],
    ['gpx-tour-temp', '18']
  ].forEach(([id, val]) => getEl(id, val));

  const code = `
    let stagedClimbs = [];
    let stagedAlpinePitches = [];
    let stagedRouteLength = '';
    let stagedRouteExen = '';
    let climbImages = [];
    let tourImages = [];
    let gpxTourImages = [];
    let gipfelList = [];
    let selectedCreateColor = { hex: '#EF4444', name: 'Rot' };
    let selectedBegehung = 'Vorstieg';
    let selectedSubBegehung = 'Onsight';
    let selectedBoulderBegehung = 'Onsight';
    let gpxPreviewMapInstance = null;
    let parsedGpxDataCache = { track: [] };
    let _pendingDiscardConfirmFn = null;
    let _pendingDiscardSourceModalId = null;

    function hasAlpinePitchData() {
      return Array.isArray(stagedAlpinePitches) && stagedAlpinePitches.length > 0;
    }
    function refreshIcons() {}
    function pushModalHistory() {}

    ${extractJsFunction(appJs, 'showUnsavedDiscardModal')}
    ${extractJsFunction(appJs, 'getClimbManualStep1Snapshot')}
    ${extractJsFunction(appJs, 'getClimbManualStep2Snapshot')}
    ${extractJsFunction(appJs, 'hasUnsavedClimbManualData')}
    ${extractJsFunction(appJs, 'closeClimbManualModal')}
    ${extractJsFunction(appJs, 'getTourManualFormSnapshot')}
    ${extractJsFunction(appJs, 'hasUnsavedTourManualData')}
    ${extractJsFunction(appJs, 'closeTourManualModal')}
    ${extractJsFunction(appJs, 'getGpxModalFormSnapshot')}
    ${extractJsFunction(appJs, 'hasUnsavedGpxModalData')}
    ${extractJsFunction(appJs, 'closeGpxModal')}

    window.confirmUnsavedDiscard = function() {
      const modalEl = document.getElementById('unsaved-discard-modal');
      if (modalEl) modalEl.classList.remove('active');
      const fn = _pendingDiscardConfirmFn;
      _pendingDiscardConfirmFn = null;
      _pendingDiscardSourceModalId = null;
      window._unsavedTriggeredByPopstate = false;
      if (typeof fn === 'function') fn();
    };

    window.cancelUnsavedDiscard = function() {
      const modalEl = document.getElementById('unsaved-discard-modal');
      if (modalEl) modalEl.classList.remove('active');
      _pendingDiscardConfirmFn = null;
      _pendingDiscardSourceModalId = null;
      window._unsavedTriggeredByPopstate = false;
    };

    function __api() {
      return {
        getEl: (id) => document.getElementById(id),
        hasUnsavedClimbManualData,
        closeClimbManualModal,
        hasUnsavedTourManualData,
        closeTourManualModal,
        hasUnsavedGpxModalData,
        closeGpxModal,
        confirmUnsavedDiscard: window.confirmUnsavedDiscard,
        cancelUnsavedDiscard: window.cancelUnsavedDiscard,
        initClimbBaseline() {
          document.getElementById('climb-manual-modal').classList.add('active');
          window._climbStep1InitialState = getClimbManualStep1Snapshot();
          window._climbStep2InitialState = null;
        },
        initClimbStep2Baseline() {
          window._climbStep2InitialState = getClimbManualStep2Snapshot();
        },
        setStagedClimbs(list) { stagedClimbs = list; },
        getStagedClimbs() { return stagedClimbs; },
        setClimbImages(list) { climbImages = list; },
        initTourBaseline() {
          document.getElementById('tour-manual-modal').classList.add('active');
          window._tourManualInitialState = getTourManualFormSnapshot();
        },
        setTourImages(list) { tourImages = list; },
        initGpxBaseline() {
          document.getElementById('gpx-modal').classList.add('active');
          window._gpxModalInitialState = getGpxModalFormSnapshot();
        }
      };
    }
    __api();
  `;

  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => getEl(id)
    },
    confirm: () => true,
    clearTimeout: () => {},
    setTimeout: () => 0
  };
  sandbox.window = sandbox;
  return vm.runInNewContext(code, sandbox);
}

describe('Unsaved input discard warning on tour & climb creation modals', () => {
  it('renders #unsaved-discard-modal with proper z-index hierarchy and styling', () => {
    expect(indexHtml).toContain('id="unsaved-discard-modal"');
    expect(indexHtml).toContain('id="btn-unsaved-keep"');
    expect(indexHtml).toContain('id="btn-unsaved-discard"');
    expect(indexHtml).toContain('Weiter bearbeiten');
    expect(indexHtml).toContain('Verwerfen');
    expect(indexHtml).not.toContain('id="unsaved-discard-close"');
    expect(indexHtml).not.toContain('unsaved-discard-icon-badge');
    const discardIdx = indexHtml.indexOf('id="btn-unsaved-discard"');
    const keepIdx = indexHtml.indexOf('id="btn-unsaved-keep"');
    expect(discardIdx).toBeGreaterThan(-1);
    expect(keepIdx).toBeGreaterThan(discardIdx);

    expect(styleCss).toMatch(/#unsaved-discard-modal[\s\S]*?z-index:\s*6000\s*!important/);
    expect(styleCss).toMatch(/#unsaved-discard-modal\s+\.modal-content\s*\{[^}]*z-index:\s*6001\s*!important/);
  });

  it('closes climb-manual-modal directly when untouched (including untouched Step 2) and warns when values or 1+/multiple climbs exist', () => {
    const env = buildDiscardTestEnv();
    env.initClimbBaseline();
    expect(env.hasUnsavedClimbManualData()).toBe(false);

    // Switching to Step 2 without touching values should still be clean
    env.initClimbStep2Baseline();
    expect(env.hasUnsavedClimbManualData()).toBe(false);

    // Closing clean modal should immediately hide it without warning
    env.closeClimbManualModal();
    expect(env.getEl('climb-manual-modal').classList.contains('active')).toBe(false);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(false);

    // Entering a value (e.g. location or route-name) should trigger warning
    env.initClimbBaseline();
    env.getEl('location-input').value = 'Peilstein';
    expect(env.hasUnsavedClimbManualData()).toBe(true);
    env.closeClimbManualModal();
    expect(env.getEl('climb-manual-modal').classList.contains('active')).toBe(true);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(true);

    // Clicking "Weiter bearbeiten" keeps modal open with entered data
    env.cancelUnsavedDiscard();
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(false);
    expect(env.getEl('climb-manual-modal').classList.contains('active')).toBe(true);
    expect(env.getEl('location-input').value).toBe('Peilstein');

    // Re-trigger and confirm "Verwerfen" closes climb modal
    env.closeClimbManualModal();
    env.confirmUnsavedDiscard();
    expect(env.getEl('climb-manual-modal').classList.contains('active')).toBe(false);

    // 1 staged climb -> warns mentioning 1 Kletterei
    env.initClimbBaseline();
    env.setStagedClimbs([{ routeName: 'Route 1' }]);
    env.closeClimbManualModal();
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(true);
    expect(env.getEl('unsaved-discard-message').textContent).toContain('1 Kletterei');

    // Confirm discard clears stagedClimbs
    env.confirmUnsavedDiscard();
    expect(env.getStagedClimbs().length).toBe(0);
    expect(env.getEl('climb-manual-modal').classList.contains('active')).toBe(false);

    // Multiple staged climbs -> warns mentioning 3 Klettereien
    env.initClimbBaseline();
    env.setStagedClimbs([{ routeName: 'R1' }, { routeName: 'R2' }, { routeName: 'R3' }]);
    env.closeClimbManualModal();
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(true);
    expect(env.getEl('unsaved-discard-message').textContent).toContain('3 Klettereien');

    // Force close (used after saving) bypasses warning
    env.cancelUnsavedDiscard();
    env.closeClimbManualModal(null, true);
    expect(env.getEl('climb-manual-modal').classList.contains('active')).toBe(false);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(false);
  });

  it('closes tour-manual-modal and gpx-modal cleanly when untouched and warns when values are entered', () => {
    const env = buildDiscardTestEnv();
    env.initTourBaseline();
    expect(env.hasUnsavedTourManualData()).toBe(false);

    env.closeTourManualModal();
    expect(env.getEl('tour-manual-modal').classList.contains('active')).toBe(false);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(false);

    // Modify tour field -> triggers warning
    env.initTourBaseline();
    env.getEl('tour-name').value = 'Rax Überschreitung';
    expect(env.hasUnsavedTourManualData()).toBe(true);
    env.closeTourManualModal();
    expect(env.getEl('tour-manual-modal').classList.contains('active')).toBe(true);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(true);

    // Discard closes tour modal
    env.confirmUnsavedDiscard();
    expect(env.getEl('tour-manual-modal').classList.contains('active')).toBe(false);

    // Force close after saving tour bypasses warning
    env.initTourBaseline();
    env.getEl('tour-dist').value = '14.5';
    env.closeTourManualModal(null, true);
    expect(env.getEl('tour-manual-modal').classList.contains('active')).toBe(false);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(false);

    // GPX modal: clean -> no warning, edited -> warns
    env.initGpxBaseline();
    expect(env.hasUnsavedGpxModalData()).toBe(false);
    env.closeGpxModal();
    expect(env.getEl('gpx-modal').classList.contains('active')).toBe(false);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(false);

    env.initGpxBaseline();
    env.getEl('gpx-tour-start').value = 'Höllental';
    expect(env.hasUnsavedGpxModalData()).toBe(true);
    env.closeGpxModal();
    expect(env.getEl('gpx-modal').classList.contains('active')).toBe(true);
    expect(env.getEl('unsaved-discard-modal').classList.contains('active')).toBe(true);

    env.confirmUnsavedDiscard();
    expect(env.getEl('gpx-modal').classList.contains('active')).toBe(false);
  });
});
