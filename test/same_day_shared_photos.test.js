import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';

const rootDir = path.resolve(__dirname, '..');
const appJs = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');
const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const styleCss = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf8');

function createPhotoTestEnv(initialDb = {}) {
  const stores = {
    touren: JSON.parse(JSON.stringify(initialDb.touren || [])),
    klettern: JSON.parse(JSON.stringify(initialDb.klettern || [])),
    trash: JSON.parse(JSON.stringify(initialDb.trash || []))
  };

  // Extract the photo pool & same-day gallery helpers from app.js
  const startMarker = 'const photoPoolMap = new Map();';
  const sIdx = appJs.indexOf(startMarker);
  const eIdx = appJs.indexOf('let currentLightboxIndex = 0;', sIdx);
  const sliceCode = appJs.slice(sIdx, eIdx);

  const elements = new Map();
  const makeEl = (id) => ({
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    style: {},
    disabled: false,
    addEventListener() {},
    appendChild() {},
    querySelector() { return null; },
    setAttribute() {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, f) { f ? this._set.add(c) : this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    }
  });

  const sandbox = {
    window: {},
    document: {
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, makeEl(id));
        return elements.get(id);
      },
      querySelectorAll() { return []; },
      addEventListener() {},
      createElement() { return makeEl('dyn'); }
    },
    dbGetAll: async (store) => JSON.parse(JSON.stringify(stores[store] || [])),
    dbGet: async (store, id) => {
      const found = (stores[store] || []).find(x => String(x.id) === String(id));
      return found ? JSON.parse(JSON.stringify(found)) : null;
    },
    dbPut: async (store, item) => {
      const list = stores[store];
      const idx = list.findIndex(x => String(x.id) === String(item.id));
      const copy = JSON.parse(JSON.stringify(item));
      if (idx >= 0) list[idx] = copy;
      else list.push(copy);
      return true;
    },
    compactTourData: (t) => t,
    escapeHtml: (s) => String(s || ''),
    formatSmartDate: (d) => d,
    getTourSportDisplayName: (s) => s || 'Wandern',
    refreshIcons: () => {},
    showToast: () => {},
    pushModalHistory: () => {},
    pendingPhotoGeotags: {},
    climbImages: [],
    tourImages: [],
    editImages: [],
    gpxTourImages: [],
    stagedClimbs: [],
    currentModalItem: null,
    currentModalType: 'tour',
    parsedGpxDataCache: null,
    _editingPhotoContainerId: null,
    _editingPhotoIdx: -1,
    rotateImageClockwise: async (src) => `${src}_rotated`,
    addEventListener: () => {},
    encodeURIComponent,
    decodeURIComponent,
    Map,
    Set,
    Date,
    Math
  };
  sandbox.window = sandbox;

  // Bind helper wrapper functions for inspectability
  vm.createContext(sandbox);
  vm.runInContext(`
    ${sliceCode}
    function convertOwnedImagesToRefsForTrash(images, transferredIds) {
      if (!Array.isArray(images) || !transferredIds || transferredIds.size === 0) return images;
      return images.map(img => {
        if (typeof img === 'object' && img !== null && img.id && transferredIds.has(String(img.id))) {
          const t = getImgTitle(img);
          return t ? { refId: String(img.id), title: t } : { refId: String(img.id) };
        }
        return img;
      });
    }
  `, sandbox);

  sandbox._stores = stores;
  sandbox._elements = elements;
  return sandbox;
}

describe('Same-day shared photos without duplicate storage', () => {
  it('renders same-day photo picker buttons in index.html, edit forms in app.js, and modal in index.html + style.css', () => {
    expect(indexHtml).toContain('id="btn-same-day-photos-climb-photo-preview"');
    expect(indexHtml).toContain('id="btn-same-day-photos-tour-photo-preview"');
    expect(indexHtml).toContain('id="btn-same-day-photos-gpx-tour-photo-preview"');
    expect(indexHtml).toContain('id="same-day-photo-modal"');
    expect(indexHtml).toContain('id="btn-apply-same-day-photos"');

    // UI refinements: Tages-Galerie title without icon, no hint banner, no group sport badge, no Abbrechen button, borderless filter-btn-apply, side-by-side photo-actions-row without dashed border or count badge
    expect(indexHtml).toContain('>Tages-Galerie</h3>');
    expect(indexHtml).toContain('Aus Tages-Galerie wählen');
    expect(indexHtml).toContain('class="photo-actions-row"');
    expect(indexHtml).toContain('class="filter-btn-apply" id="btn-apply-same-day-photos"');
    expect(indexHtml).not.toContain('same-day-photo-count-badge');
    expect(indexHtml).not.toContain('closeSameDayPhotoGallery()" style="padding: 10px 14px');
    expect(appJs).not.toContain('same-day-gallery-hint');
    expect(appJs).not.toContain('same-day-gallery-group-badge');
    expect(appJs).not.toContain('same-day-photo-count-badge');

    // Both edit climb & edit tour include same-day picker trigger side-by-side
    const editBtnMatches = appJs.match(/id="btn-same-day-photos-edit-photo-preview"/g) || [];
    expect(editBtnMatches.length).toBe(2);

    expect(styleCss).toContain('.photo-actions-row');
    expect(styleCss).toContain('.photo-actions-row.has-same-day-photos');
    expect(styleCss).toContain('.same-day-photo-trigger-btn');
    expect(styleCss).toMatch(/\.same-day-photo-trigger-btn\s*\{[^}]*border:\s*1\.5px\s+solid\s+var\(--card-border\)\s*!important;/);
    expect(styleCss).not.toContain('.same-day-photo-count-badge');
    expect(styleCss).toContain('#same-day-photo-modal');
    expect(styleCss).toContain('.same-day-gallery-grid');
  });

  it('shows Tages-Galerie button and has-same-day-photos layout only when same-day photos exist', async () => {
    const sampleDataUrl = 'data:image/jpeg;base64,' + 'Q'.repeat(120);
    const env = createPhotoTestEnv({
      touren: [
        { id: 501, date: '2026-11-25', tourName: 'Morning Tour', sportart: 'wandern', images: [sampleDataUrl] }
      ]
    });

    const rowEl = {
      classList: {
        _set: new Set(),
        add(c) { this._set.add(c); },
        remove(c) { this._set.delete(c); },
        contains(c) { return this._set.has(c); }
      }
    };
    const triggerBtn = env.document.getElementById('btn-same-day-photos-tour-photo-preview');
    triggerBtn.closest = (sel) => (sel === '.photo-actions-row' ? rowEl : null);

    // Date WITH photos -> visible + has-same-day-photos
    env.document.getElementById('tour-date').value = '2026-11-25';
    await env.updateSameDayPhotoTriggerState('tour-photo-preview');
    expect(triggerBtn.style.display).toBe('flex');
    expect(rowEl.classList.contains('has-same-day-photos')).toBe(true);

    // Date WITHOUT photos -> completely hidden + full width (class removed)
    env.document.getElementById('tour-date').value = '2026-11-26';
    await env.updateSameDayPhotoTriggerState('tour-photo-preview');
    expect(triggerBtn.style.display).toBe('none');
    expect(rowEl.classList.contains('has-same-day-photos')).toBe(false);
  });

  it('finds same-day photos across own tours & climbs while excluding the current entry and other days', async () => {
    const sampleDataUrl1 = 'data:image/jpeg;base64,' + 'A'.repeat(120);
    const sampleDataUrl2 = 'data:image/jpeg;base64,' + 'B'.repeat(120);
    const otherDayDataUrl = 'data:image/jpeg;base64,' + 'C'.repeat(120);

    const env = createPhotoTestEnv({
      touren: [
        { id: 101, date: '2026-11-25', tourName: 'Aufstieg Schneeberg', sportart: 'bergsteigen', images: [sampleDataUrl1] },
        { id: 102, date: '2026-11-25', tourName: 'Abfahrt', sportart: 'skitour', images: [] },
        { id: 103, date: '2026-11-24', tourName: 'Vortag', sportart: 'wandern', images: [otherDayDataUrl] }
      ],
      klettern: [
        { id: 201, date: '2026-11-25', routeName: 'Südwand', kletterart: 'Alpinklettern', images: [{ url: sampleDataUrl2, title: 'Gipfel' }] }
      ]
    });

    const groups = await env.getSameDayPhotoSources('2026-11-25', '102', 'tour-photo-preview');
    expect(groups.length).toBe(2);
    expect(groups.map(g => g.title)).toEqual(['Aufstieg Schneeberg', 'Südwand']);
    expect(groups[0].photos[0].src).toBe(sampleDataUrl1);
    expect(groups[1].photos[0].title).toBe('Gipfel');
  });

  it('links selected photos via lightweight refId without duplicating base64 image data and resolves them in both tours', async () => {
    const bigBase64 = 'data:image/jpeg;base64,' + 'X'.repeat(400);
    const env = createPhotoTestEnv({
      touren: [
        {
          id: 1,
          date: '2026-11-25',
          tourName: 'Tour A',
          sportart: 'wandern',
          images: [{ url: bigBase64, title: 'Panorama' }],
          photoGeotags: { [bigBase64]: { lat: 47.7, lng: 15.8 } }
        },
        {
          id: 2,
          date: '2026-11-25',
          tourName: 'Tour B',
          sportart: 'laufen',
          images: []
        }
      ]
    });

    env.currentModalType = 'tour';
    env.currentModalItem = env._stores.touren[1];
    env.editImages = [];
    env.document.getElementById('edit-tour-date').value = '2026-11-25';

    await env.openSameDayPhotoGallery('edit-photo-preview');
    const firstKey = Array.from(env._sameDayGalleryState?.keyToBestPhoto?.keys?.() || [])[0];
    // Access via vm because let _sameDayGalleryState is block-scoped in vm
    const pickKeys = await vm.runInContext(`
      (async () => {
        const k = Array.from(_sameDayGalleryState.keyToBestPhoto.keys())[0];
        toggleSameDayPhotoSelection(encodeURIComponent(k));
        await applySameDayPhotoSelection();
        return editImages;
      })()
    `, env);

    expect(pickKeys.length).toBe(1);
    // Tour B holds only a lightweight refId + title, NO url / base64 payload!
    expect(pickKeys[0].refId).toBeTruthy();
    expect(pickKeys[0].url).toBeUndefined();
    expect(pickKeys[0].title).toBe('Panorama');
    expect(JSON.stringify(pickKeys[0]).length).toBeLessThan(80);

    // Source Tour A was promoted to hold the canonical { id, url } ONCE
    const tourA = env._stores.touren.find(t => t.id === 1);
    expect(tourA.images[0].id).toBe(pickKeys[0].refId);
    expect(tourA.images[0].url).toBe(bigBase64);

    // Resolving via getImgSrc works identically for BOTH Tour A and Tour B
    expect(env.getImgSrc(tourA.images[0])).toBe(bigBase64);
    expect(env.getImgSrc(pickKeys[0])).toBe(bigBase64);
    expect(env.isValidImgItem(pickKeys[0])).toBe(true);
    expect(env.pendingPhotoGeotags[pickKeys[0].refId]).toEqual({ lat: 47.7, lng: 15.8 });
  });

  it('transfers canonical photo ownership to Tour B when Tour A deletes the photo or moves to trash', async () => {
    const bigBase64 = 'data:image/jpeg;base64,' + 'Z'.repeat(300);
    const env = createPhotoTestEnv({
      touren: [
        { id: 10, date: '2026-11-25', tourName: 'Owner', images: [{ id: 'ph_test_1', url: bigBase64, title: 'Orig' }] },
        { id: 20, date: '2026-11-25', tourName: 'Linker', images: [{ refId: 'ph_test_1', title: 'LinkTitle' }] }
      ]
    });

    const transferred = await env.transferSharedPhotoOwnership(env._stores.touren[0].images, new Set(['10']));
    expect(transferred.has('ph_test_1')).toBe(true);

    // Tour B now owns the canonical url, preserving its custom title
    const tourB = env._stores.touren.find(t => t.id === 20);
    expect(tourB.images[0]).toEqual({ id: 'ph_test_1', url: bigBase64, title: 'LinkTitle' });
    expect(env.getImgSrc(tourB.images[0])).toBe(bigBase64);
  });
});
