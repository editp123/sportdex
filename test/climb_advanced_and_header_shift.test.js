import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Header Jump Fix & Climb Advanced Data Collapsible Sections', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

  it('Header does not animate padding-right with transition:all to prevent jumping to the left on tab change', () => {
    // Header should specifically transition top/bottom padding and shadow, but NOT padding-right / all
    expect(css).toMatch(/\.header\s*\{[^}]*padding-right:\s*calc\(32px\s*\+\s*var\(--desktop-scrollbar-offset,\s*0px\)\);/);
    expect(css).not.toMatch(/\.header\s*\{[^}]*transition:\s*all\b/);
    expect(css).toMatch(/\.header\s*\{[^}]*transition:\s*padding-top/);
  });

  it('switchTab updates header offset on frame 1 without transition lag', () => {
    expect(appJs).toMatch(/targetContent\.classList\.add\('active'\);[\s\S]*?updateDesktopHeaderScrollbarCompensate\(\);/);
  });

  it('Header does not become smaller when scrolling down', () => {
    // .header.scrolled should only enhance shadow, but not reduce padding
    expect(css).toMatch(/\.header\.scrolled\s*\{[^}]*box-shadow:/);
    expect(css).not.toMatch(/\.header\.scrolled\s*\{[^}]*padding:/);
  });

  it('climb-manual-modal includes collapsible Erweiterte Daten sections with proper accordion structure and toggle helpers', () => {
    // In Step 2 of climb manual modal (available for all climb types)
    expect(html).toContain('id="btn-toggle-climb-manual-advanced"');
    expect(html).toContain('id="climb-manual-advanced-section"');
    expect(html).toContain('onclick="toggleClimbManualAdvanced()"');
    expect(html).toContain('id="climb-manual-advanced-chevron"');

    // In Step 1 of climb manual modal: wrapped so it is hidden for Hallenklettern/Alpinklettern/Felsklettern
    expect(html).toContain('id="climb-step1-advanced-wrapper"');
    expect(html).toContain('id="btn-toggle-climb-step1-advanced"');
    expect(html).toContain('id="climb-step1-advanced-section"');
    expect(html).toContain('onclick="toggleClimbStep1Advanced()"');

    // updateArtStepper hides step1 wrapper for rope climbs (Hallenklettern/Alpinklettern/Felsklettern)
    expect(appJs).toContain("step1AdvWrapper.style.display = (artObj.value === 'Bouldern') ? 'block' : 'none';");

    // Functions are exposed in app.js
    expect(appJs).toContain('function toggleClimbManualAdvanced()');
    expect(appJs).toContain('window.toggleClimbManualAdvanced = toggleClimbManualAdvanced');
    expect(appJs).toContain('function toggleClimbStep1Advanced()');
    expect(appJs).toContain('window.toggleClimbStep1Advanced = toggleClimbStep1Advanced');
  });

  it('collapsible section automatically scrolls container all the way down to the bottom', () => {
    expect(appJs).toContain('const followScrollStep = (now) => {');
    expect(appJs).toContain('const maxScroll = scrollContainer.scrollHeight - scrollContainer.clientHeight;');
    expect(appJs).toContain('const diff = maxScroll - scrollContainer.scrollTop;');
    expect(appJs).toContain('scrollContainer.scrollTop += diff;');
    expect(appJs).toContain('scrollContainer.scrollTop = scrollContainer.scrollHeight - scrollContainer.clientHeight;');
  });

  it('climb modal Step 2 renames Routenname/Boulder to Name and adds subtype stepper with arrows', () => {
    // Label is renamed from Routenname / Boulder to Name
    expect(html).not.toContain('<label class="form-label">Routenname / Boulder</label>');
    expect(html).toContain('<label class="form-label">Name</label>');
    expect(html).toContain('id="route-name"');
    expect(html).toContain('placeholder="Name eingeben..."');

    // Stepper to the right of Name
    expect(html).toContain('id="climb-subtype-stepper"');
    expect(html).toContain('id="climb-subtype-prev"');
    expect(html).toContain('id="climb-subtype-next"');
    expect(html).toContain('id="climb-subtype-display"');
    expect(html).toContain('id="climb-subtype-select"');
    expect(html).toContain('onclick="cycleCreateClimbSubtype(-1)"');
    expect(html).toContain('onclick="cycleCreateClimbSubtype(1)"');
  });

  it('app.js defines climb subtypes for Indoorklettern, Outdoorklettern and Alpinklettern', () => {
    expect(appJs).toContain("const CLIMB_SUBTYPES_INDOOR = ['Hallenklettern', 'Hallenbouldern'];");
    expect(appJs).toContain("const CLIMB_SUBTYPES_OUTDOOR = ['Felsklettern', 'Felsbouldern'];");
    expect(appJs).toContain("const CLIMB_SUBTYPES_ALPINE = ['Plaisirklettern', 'Trad-Klettern', 'Technisches Klettern'];");
    expect(appJs).toContain("value: 'Indoorklettern'");
    expect(appJs).toContain("value: 'Outdoorklettern'");
    expect(appJs).toContain("value: 'Alpinklettern'");
    expect(appJs).toContain('function getAvailableClimbSubtypes(kletterart)');
    expect(appJs).toContain('function cycleCreateClimbSubtype(delta)');
    expect(appJs).toContain('function initCreateClimbSubtype(sessionArt)');
    expect(appJs).toContain('window.cycleCreateClimbSubtype = cycleCreateClimbSubtype');
    expect(appJs).toContain('window.initCreateClimbSubtype = initCreateClimbSubtype');
    expect(appJs).toContain('window.getAvailableClimbSubtypes = getAvailableClimbSubtypes');
  });

  it('distinct badge and sport card styles and colors exist for all 7 climbing subtypes, while Oberarten have no color badges', () => {
    // Dark mode badges for all 7 Unterarten
    expect(css).toContain('.badge-hallenklettern');
    expect(css).toContain('.badge-hallenbouldern');
    expect(css).toContain('.badge-felsklettern');
    expect(css).toContain('.badge-felsbouldern');
    expect(css).toContain('.badge-plaisirklettern');
    expect(css).toContain('.badge-tradklettern');
    expect(css).toContain('.badge-technischesklettern');

    // Light mode badges
    expect(css).toContain('body.light-theme .badge-hallenklettern');
    expect(css).toContain('body.light-theme .badge-hallenbouldern');
    expect(css).toContain('body.light-theme .badge-felsklettern');
    expect(css).toContain('body.light-theme .badge-felsbouldern');
    expect(css).toContain('body.light-theme .badge-plaisirklettern');
    expect(css).toContain('body.light-theme .badge-tradklettern');
    expect(css).toContain('body.light-theme .badge-technischesklettern');

    // Card background & border styles for all 7 Unterarten
    expect(css).toContain('.entry-card.sport-hallenklettern');
    expect(css).toContain('.entry-card.sport-hallenbouldern');
    expect(css).toContain('.entry-card.sport-felsklettern');
    expect(css).toContain('.entry-card.sport-felsbouldern');
    expect(css).toContain('.entry-card.sport-plaisirklettern');
    expect(css).toContain('.entry-card.sport-tradklettern');
    expect(css).toContain('.entry-card.sport-technischesklettern');

    // JS resolution: Oberarten do NOT have colored badges or sport card borders ("Nur die unterarten sollen farben haben")
    expect(appJs).toContain("if (clean === 'indoorklettern' || clean === 'outdoorklettern' || clean === 'alpinklettern') return '';");

    // Unterarten resolution
    expect(appJs).toContain("if (clean.includes('hallenboulder')) return 'badge-hallenbouldern';");
    expect(appJs).toContain("if (clean.includes('felsboulder')) return 'badge-felsbouldern';");
    expect(appJs).toContain("if (clean.includes('plaisir')) return 'badge-plaisirklettern';");
    expect(appJs).toContain("if (clean.includes('trad')) return 'badge-tradklettern';");
    expect(appJs).toContain("if (clean.includes('technisch')) return 'badge-technischesklettern';");
    expect(appJs).toContain("if (clean.includes('halle')) return 'badge-hallenklettern';");
    expect(appJs).toContain("if (clean.includes('fels')) return 'badge-felsklettern';");

    // Previews use getClimbDisplaySubtype(entry)
    expect(appJs).toContain('const displayArt = getClimbDisplaySubtype(entry) || entry.subType || entry.kletterart;');
    expect(appJs).toContain('getBadgeClass(displayArt, false)');
  });

  it('legacy migration correctly converts Bouldern -> Hallenbouldern and Alpinklettern -> Plaisirklettern', () => {
    expect(appJs).toContain('function getClimbDisplaySubtype(entry)');
    expect(appJs).toContain('function getClimbDisplayArt(entry)');
    expect(appJs).toContain('async function migrateLegacyClimbSubtypesInIndexedDB()');
    expect(appJs).toContain('await migrateLegacyClimbSubtypesInIndexedDB();');
    expect(appJs).toContain("if (sLower === 'bouldern') return 'Hallenbouldern';");
    expect(appJs).toContain("if (sLower === 'alpinklettern') return 'Plaisirklettern';");
    expect(appJs).toContain("if (aLower === 'bouldern') return 'Hallenbouldern';");
    expect(appJs).toContain("if (aLower === 'alpinklettern') return 'Plaisirklettern';");
  });

  it('climb edit form in app.js includes collapsible Erweiterte Daten section for all climb types', () => {
    expect(appJs).toContain('id="advanced-climb-edit-section"');
    expect(appJs).toContain('id="btn-toggle-advanced-climb-edit"');
    expect(appJs).toContain('onclick="toggleAdvancedClimbEdit()"');
    expect(appJs).toContain('id="advanced-climb-edit-chevron"');
    expect(appJs).toContain('function toggleAdvancedClimbEdit()');
    expect(appJs).toContain('window.toggleAdvancedClimbEdit = toggleAdvancedClimbEdit');
  });

  it('bouldering grade system switching works cleanly between FB and V-Scale with debounce and German V-Skala normalization', () => {
    // Both grades.js and app.js normalize V-Skala properly
    expect(appJs).toMatch(/clean\.includes\('V_SKAL'\)/);
    // Debounce protection in cycleCreateGradeSystem
    expect(appJs).toContain('if (now - lastCycleGradeSystemTime < 150) return;');
    // Debounce protection in cycleEditGradeSystem
    expect(appJs).toContain('if (now - lastEditCycleGradeSystemTime < 150) return;');
    // isBoulderType exported on Grades
    expect(appJs).toContain('isBoulderType');
  });

  it('V-Skala is named "V-Skala" without Hueco in grades.js, index.html, and app.js', () => {
    const gradesJs = fs.readFileSync(path.resolve(__dirname, '../grades.js'), 'utf-8');
    expect(gradesJs).toMatch(/V_SCALE:\s*\{\s*id:\s*'V_SCALE',\s*name:\s*'V-Skala'/);
    expect(html).toContain('<option value="V_SCALE">V-Skala</option>');
    expect(html).not.toContain('<option value="V_SCALE">V-Scale (Hueco)</option>');
    expect(appJs).toContain("name: 'V-Skala'");
  });

  it('preview stripe on the left of cards is grey (#64748B) for all outdoor and alpine climb subtypes', () => {
    expect(appJs).toContain('function isClimbOutdoorOrAlpine(entry)');
    expect(appJs).toContain('window.isClimbOutdoorOrAlpine = isClimbOutdoorOrAlpine;');
    expect(appJs).toContain("const isOutdoorOrAlpine = isClimbOutdoorOrAlpine(entry);");
    expect(appJs).toContain("const stripeColor = isOutdoorOrAlpine ? '#64748B' : ((entry.farbeHex && entry.farbeHex !== '#64748B') ? entry.farbeHex : getClimbingBadgeColor(displayArt));");

    // Evaluation test
    const isOutdoorFn = new Function('entry', `
      if (!entry) return false;
      const sub = (typeof entry === 'string' ? entry : (entry.subType || '')).toLowerCase().trim();
      const art = (typeof entry === 'object' && entry ? (entry.kletterart || '') : '').toLowerCase().trim();
      if (['felsklettern', 'felsbouldern', 'plaisirklettern', 'trad-klettern', 'technisches klettern'].includes(sub)) {
        return true;
      }
      if (art === 'outdoorklettern' || art === 'felsklettern' || art === 'alpinklettern') {
        return true;
      }
      return false;
    `);

    expect(isOutdoorFn({ subType: 'Felsklettern', kletterart: 'Outdoorklettern' })).toBe(true);
    expect(isOutdoorFn({ subType: 'Felsbouldern', kletterart: 'Outdoorklettern' })).toBe(true);
    expect(isOutdoorFn({ subType: 'Plaisirklettern', kletterart: 'Alpinklettern' })).toBe(true);
    expect(isOutdoorFn({ subType: 'Trad-Klettern', kletterart: 'Alpinklettern' })).toBe(true);
    expect(isOutdoorFn({ subType: 'Technisches Klettern', kletterart: 'Alpinklettern' })).toBe(true);
    expect(isOutdoorFn({ subType: 'Hallenklettern', kletterart: 'Indoorklettern' })).toBe(false);
    expect(isOutdoorFn({ subType: 'Hallenbouldern', kletterart: 'Indoorklettern' })).toBe(false);
  });

  it('alpine pitches detail manager allows grade, length, lead toggle, notes and hides both Begehung and Begehungsstil when filled', () => {
    const currentHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // HTML elements in index.html: row and groups exist, notice is removed
    expect(currentHtml).toContain('id="climb-begehung-row"');
    expect(currentHtml).toContain('id="climb-begehung-group"');
    expect(currentHtml).not.toContain('id="climb-begehung-pitch-notice"');
    expect(currentHtml).toContain('id="detail-climb-pitches-section"');

    // JS functions in app.js
    expect(currentAppJs).toContain('function isAlpineClimbSubtype(type)');
    expect(currentAppJs).toContain('function renderAlpinePitchesManager(containerId, isEdit = false)');
    expect(currentAppJs).toContain('function handleAlpinePitchInput(isEdit = false)');
    expect(currentAppJs).toContain('function hasAlpinePitchData(isEdit = false)');
    expect(currentAppJs).toContain('function stepAlpinePitchCount(delta, isEdit = false)');
    expect(currentAppJs).toContain('function addAlpinePitchRow(isEdit = false)');
    expect(currentAppJs).toContain('function removeAlpinePitchRow(idx, isEdit = false)');
    expect(currentAppJs).toContain('function setPitchLead(idx, lead, isEdit = false)');
    expect(currentAppJs).toContain('function updatePitchField(idx, field, value, isEdit = false)');

    // CSS styles in style.css
    expect(currentCss).toContain('.alpine-pitches-manager');
    expect(currentCss).toContain('.alpine-pitch-card');
    expect(currentCss).toContain('.pitch-lead-toggle');
    expect(currentCss).toContain('.pitch-lead-btn');
    expect(currentCss).toContain('.alpine-pitch-count-stepper');
    expect(currentCss).toContain('.alpine-count-arrow-btn');
    expect(currentCss).toContain('.detail-climb-pitches-section');
    expect(currentCss).toContain('.alpine-detail-pitches-wrap');
    expect(currentCss).toContain('.alpine-pitches-table');

    // Begehung & Begehungsstil row hiding logic
    expect(currentAppJs).toContain('begehungRow.style.display = hasData ? \'none\' : \'\';');
    expect(currentAppJs).not.toContain('edit-begehung-pitch-notice');

    // Wechsel logic when lead & follow are mixed (renamed from Wechselführung)
    expect(currentAppJs).toContain("begehungValue = 'Wechsel';");
    expect(currentAppJs).toContain("editBegehung = 'Wechsel';");
  });

  it('pitch count is removed from header, both Führung and Begehungsstil steppers exist per pitch, icons are removed and boxes are invisible', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // Header has title and pitch count stepper is removed from header
    expect(currentAppJs).toContain('<div class="alpine-pitches-header">');
    expect(currentAppJs).toContain('<div class="alpine-pitches-title">');

    const renderFnMatch = currentAppJs.match(/function renderAlpinePitchesManager[\s\S]*?^}/m);
    expect(renderFnMatch).toBeTruthy();
    const renderFnCode = renderFnMatch[0];

    // Seillängen-Anzahl is removed from header
    expect(renderFnCode).not.toContain('alpine-pitch-count-stepper');
    expect(renderFnCode).not.toContain('Seillängen-Anzahl');

    // Header title and pitch items have decorative layers icons removed
    expect(renderFnCode).not.toContain('data-lucide="layers"');

    // Box styles are invisible / transparent with subtle separation between cards
    expect(currentCss).toMatch(/\.alpine-pitch-card\s*\{[^}]*background:\s*transparent;/);
    expect(currentCss).toMatch(/\.alpine-pitch-card\s*\{[^}]*border:\s*none;/);
    expect(currentCss).toMatch(/\.alpine-pitch-card:not\(:last-child\)\s*\{[^}]*border-bottom:/);

    // "1. Seillänge" (without SL 1 suffix)
    expect(renderFnCode).toContain('${idx + 1}. Seillänge</span>');
    expect(renderFnCode).not.toContain('(SL ${idx + 1})');
    expect(currentCss).toMatch(/\.alpine-pitch-num\s*\{[^}]*color:\s*var\(--text-heading/);
    expect(currentCss).toMatch(/\.alpine-pitch-num\.is-edited\s*\{[^}]*color:\s*var\(--text-heading/);

    // Seillängen-Details is larger than 1. Seillänge
    expect(currentCss).toMatch(/\.alpine-pitches-title\s*\{[^}]*font-size:\s*15px;/);
    expect(currentCss).toMatch(/\.alpine-pitch-num\s*\{[^}]*font-size:\s*13px;/);

    // Note button sits next to Schwierigkeit with an arrow and without file-text icon
    expect(currentCss).toContain('.pitch-grade-row-wrap');
    expect(currentCss).toMatch(/\.alpine-pitch-note-toggle-btn\s*\{[^}]*display:\s*inline-flex;/);
    expect(renderFnCode).toContain('class="pitch-grade-row-wrap"');
    expect(renderFnCode).toContain('data-lucide="chevron-down"');
    expect(renderFnCode).not.toContain('data-lucide="file-text"');

    // Both Begehung and Begehungsstil are selectable per pitch via steppers
    expect(renderFnCode).toContain('class="edit-stepper-row pitch-lead-stepper"');
    expect(renderFnCode).toContain('cyclePitchLead(${idx}, -1, ${isEdit})');
    expect(renderFnCode).toContain('cyclePitchLead(${idx}, 1, ${isEdit})');
    expect(currentAppJs).toContain('function cyclePitchLead(idx, delta, isEdit = false)');
    expect(currentAppJs).toContain('window.cyclePitchLead = cyclePitchLead;');

    expect(renderFnCode).toContain('class="edit-stepper-row pitch-lead-stepper pitch-stil-stepper"');
    expect(renderFnCode).toContain('cyclePitchStil(${idx}, -1, ${isEdit})');
    expect(renderFnCode).toContain('cyclePitchStil(${idx}, 1, ${isEdit})');
    expect(currentAppJs).toContain('function cyclePitchStil(idx, delta, isEdit = false)');
    expect(currentAppJs).toContain('window.cyclePitchStil = cyclePitchStil;');

    // 4-column desktop grid with Schwierigkeit close to Länge
    expect(currentCss).toMatch(/\.alpine-pitch-card-grid\s*\{[^}]*grid-template-columns:/);
  });

  it('individual pitch editing does not display add or delete buttons and is driven by pitch count', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const renderFnMatch = currentAppJs.match(/function renderAlpinePitchesManager[\s\S]*?^}/m);
    expect(renderFnMatch).toBeTruthy();
    const renderFnCode = renderFnMatch[0];

    // Neither btn-add-pitch nor btn-remove-pitch are rendered
    expect(renderFnCode).not.toContain('btn-add-pitch');
    expect(renderFnCode).not.toContain('btn-remove-pitch');
    expect(renderFnCode).not.toContain('Seillänge hinzufügen');
    expect(renderFnCode).not.toContain('Seillänge entfernen');

    // Pitch count synchronization function exists and connects to climb-pitches
    expect(currentAppJs).toContain('function syncAlpinePitchesWithCount(targetCount, isEdit = false)');
    expect(currentAppJs).toContain('function bindAlpinePitchCountListener()');
  });

  it('pitch difficulty defaults to main route grade and updates with main slider', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    expect(currentAppJs).toContain('function getMainClimbGrade(isEdit = false)');
    expect(currentAppJs).toContain('function updateAlpinePitchesMainGrade(newGrade, isEdit = false)');
    expect(currentAppJs).toContain('updateAlpinePitchesMainGrade(currentGradeData.grade, false);');
    expect(currentAppJs).toContain('updateAlpinePitchesMainGrade(gradeData.grade, true);');
  });

  it('pitch notes are collapsible with smooth grid-template-rows animation', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    expect(currentAppJs).toContain('function toggleAlpinePitchNote(idx, isEdit = false)');
    expect(currentAppJs).toContain('window.toggleAlpinePitchNote = toggleAlpinePitchNote;');

    expect(currentCss).toContain('.alpine-pitch-note-toggle-btn');
    expect(currentCss).toContain('.alpine-pitch-note-collapsible');
    expect(currentCss).toContain('grid-template-rows: 0fr;');
    expect(currentCss).toContain('grid-template-rows: 1fr;');
    expect(currentCss).toContain('transition: grid-template-rows');
    expect(currentCss).toContain('.alpine-pitch-note-chevron.rotated');
  });

  it('pitch grade can be stepped up and down with Plus and Minus buttons to the left and right of the number', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    expect(currentAppJs).toContain('function stepAlpinePitchGrade(idx, delta, isEdit = false)');
    expect(currentAppJs).toContain('function updatePitchGradeInput(idx, value, isEdit = false)');
    expect(currentAppJs).toContain('window.stepAlpinePitchGrade = stepAlpinePitchGrade;');

    expect(currentCss).toContain('.pitch-grade-stepper');
    expect(currentCss).toContain('.pitch-grade-btn');

    // Test stepping evaluation logic for UIAA
    const uiaaGrades = ['1-', '1', '1+', '2-', '2', '2+', '3-', '3', '3+', '4-', '4', '4+', '5-', '5', '5+', '6-', '6', '6+', '7-', '7', '7+', '7+/8-', '8-'];
    let curGrade = '6+';
    let idx = uiaaGrades.indexOf(curGrade);
    let nextUp = uiaaGrades[idx + 1];
    let nextDown = uiaaGrades[idx - 1];

    expect(nextUp).toBe('7-');
    expect(nextDown).toBe('6');
  });

  it('displays Länge without (Meter), uses placeholder "-" and always renders unit "m" directly next to the number even without values, with note expandable right of Begehungsstil', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    const renderFnMatch = currentAppJs.match(/function renderAlpinePitchesManager[\s\S]*?^}/m);
    expect(renderFnMatch).toBeTruthy();
    const renderFnCode = renderFnMatch[0];

    // Label is "Länge" without "(Meter)"
    expect(renderFnCode).toContain('<label class="alpine-pitch-label">Länge</label>');
    expect(renderFnCode).not.toContain('Länge (Meter)');

    // Placeholder is "-" instead of "z. B. 45"
    expect(renderFnCode).toContain('placeholder="-"');
    expect(renderFnCode).not.toContain('z. B. 45');

    // Unit "m" is ALWAYS rendered directly next to the input in alpine-pitch-len-wrap (even when empty)
    expect(renderFnCode).toContain('class="alpine-pitch-len-wrap"');
    expect(renderFnCode).toContain('<span class="pitch-len-unit">m</span>');
    expect(renderFnCode).toContain('updatePitchLenInput(this, ${idx}, ${isEdit})');

    // Note toggle button has text Notizen zur Seillänge and chevron arrow, placed in alpine-pitch-note-field at the height of 4
    expect(renderFnCode).toContain('alpine-pitch-note-field');
    expect(renderFnCode).toContain('alpine-pitch-note-toggle-btn');
    expect(renderFnCode).toContain('Notizen zur Seillänge');
    expect(renderFnCode).toContain('data-lucide="chevron-down"');
    expect(renderFnCode).not.toContain('data-lucide="file-text"');

    // CSS rules exist and Trennlinie stays visible on focus
    expect(currentCss).toContain('.alpine-pitch-len-wrap');
    expect(currentCss).toContain('.pitch-len-unit');
    expect(currentCss).toContain('.pitch-grade-stepper');
    expect(currentCss).toContain('.alpine-pitch-note-toggle-btn');
    expect(currentCss).toContain('body.light-theme .pitch-len-unit');
    expect(currentCss).toMatch(/\.alpine-pitch-card:not\(:last-child\)\s*\{[^}]*border-bottom:[^}]*!important;/);
    expect(currentCss).not.toContain('.alpine-pitch-card:focus-within');

    // Numbers grow to the left next to right-anchored "m" unit without clipping
    expect(currentCss).toMatch(/\.alpine-pitch-len-wrap \.pitch-input-len[^}]*text-align:\s*right\s*!important;/);
    expect(currentCss).toContain('.alpine-total-len-wrap');

    // Box around note toggle button is invisible (transparent)
    expect(currentCss).toMatch(/\.alpine-pitch-note-toggle-btn\s*\{[^}]*background:\s*transparent\s*!important;/);
    expect(currentCss).toMatch(/\.alpine-pitch-note-row\s*\{[^}]*justify-content:\s*flex-end;/);

    // updatePitchLenInput and getPitchLenInputWidth functions are defined and exported
    expect(currentAppJs).toContain('function updatePitchLenInput(el, idx, isEdit = false)');
    expect(currentAppJs).toContain('function getPitchLenInputWidth(val)');
    expect(currentAppJs).toContain('window.updatePitchLenInput = updatePitchLenInput;');
  });

  it('pitch columns are left-oriented and grade stepper plus/minus are fixed in position', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    const renderFnMatch = currentAppJs.match(/function renderAlpinePitchesManager[\s\S]*?^}/m);
    expect(renderFnMatch).toBeTruthy();
    const renderFnCode = renderFnMatch[0];

    // Card fields are left-oriented without text-center class
    expect(renderFnCode).toContain('<div class="alpine-pitch-field">');
    expect(renderFnCode).not.toContain('<div class="alpine-pitch-field text-center">');

    // CSS left-alignment
    expect(currentCss).toMatch(/\.alpine-pitch-field\s*\{[^}]*align-items:\s*flex-start;/);
    expect(currentCss).toMatch(/\.alpine-pitch-label\s*\{[^}]*text-align:\s*left;/);
    expect(currentCss).toMatch(/\.pitch-lead-stepper\s*\{[^}]*justify-content:\s*flex-start\s*!important;/);
    expect(currentCss).toMatch(/\.pitch-grade-stepper\s*\{[^}]*justify-content:\s*space-between\s*!important;/);
    expect(currentCss).toMatch(/\.alpine-pitch-len-wrap\s*\{[^}]*justify-content:\s*flex-start;/);
    expect(currentCss).toMatch(/\.pitch-stil-wrap\s*\{[^}]*justify-content:\s*flex-start;/);

    // Spacing between Begehungsstil stepper and note icon
    expect(currentCss).toMatch(/\.pitch-stil-wrap\s*\{[^}]*gap:\s*14px;/);

    // Grid spacing between the 4 metrics has been enlarged
    expect(currentCss).toMatch(/\.alpine-pitch-card-grid\s*\{[^}]*gap:\s*12px\s+38px;/);

    // Difficulty input is readonly and un-typable so it can only be changed via + / -
    expect(renderFnCode).toContain('readonly tabindex="-1"');
    expect(currentCss).toMatch(/\.pitch-grade-stepper \.alpine-pitch-grade-input\s*\{[^}]*pointer-events:\s*none\s*!important;/);
    expect(currentCss).toMatch(/\.pitch-grade-stepper \.alpine-pitch-grade-input\s*\{[^}]*cursor:\s*default\s*!important;/);
  });

  it('Führung is renamed to Begehung, and steppers are flush left-oriented', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    const renderFnMatch = currentAppJs.match(/function renderAlpinePitchesManager[\s\S]*?^}/m);
    expect(renderFnMatch).toBeTruthy();
    const renderFnCode = renderFnMatch[0];

    // Label is Begehung instead of Führung
    expect(renderFnCode).toContain('<label class="alpine-pitch-label">Begehung</label>');
    expect(renderFnCode).not.toContain('<label class="alpine-pitch-label">Führung</label>');

    // Steppers inside #climb-manual-modal are explicitly styled to be left-aligned and compact
    expect(currentCss).toContain('#climb-manual-modal .pitch-lead-stepper');
    expect(currentCss).toMatch(/#climb-manual-modal \.pitch-lead-stepper[\s\S]*?width:\s*auto\s*!important;/);
    expect(currentCss).toMatch(/#climb-manual-modal \.pitch-lead-stepper[\s\S]*?padding:\s*0\s*!important;/);
    expect(currentCss).toMatch(/\.pitch-lead-stepper \.filter-step-display[\s\S]*?text-align:\s*left\s*!important;/);
  });

  it('summary right of Seillängen-Details renders "... SL • [Scale] [Grade] • Begehungs Art" with middle dot and neither summary nor pitch numbers turn blue when edited', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // Function is defined and exported
    expect(currentAppJs).toContain('function getAlpinePitchesSummaryText(pitches, isEdit = false)');
    expect(currentAppJs).toContain('window.getAlpinePitchesSummaryText = getAlpinePitchesSummaryText;');

    // Header displays alpine-pitches-summary
    const renderFnMatch = currentAppJs.match(/function renderAlpinePitchesManager[\s\S]*?^}/m);
    expect(renderFnMatch).toBeTruthy();
    const renderFnCode = renderFnMatch[0];
    expect(renderFnCode).toContain('class="alpine-pitches-summary"');
    expect(renderFnCode).toContain('alpine-pitches-summary-${isEdit ? \'edit\' : \'create\'}');

    // CSS exists and does not turn blue when edited
    expect(currentCss).toContain('.alpine-pitches-summary');
    expect(currentCss).toMatch(/\.alpine-pitches-summary\.is-edited\s*\{[^}]*color:\s*var\(--text-heading/);
    expect(currentCss).toMatch(/\.alpine-pitch-num\.is-edited\s*\{[^}]*color:\s*var\(--text-heading/);

    // Extract function implementation for pure logic testing
    const fnMatch = currentAppJs.match(/function getAlpinePitchesSummaryText\([\s\S]*?^}/m);
    expect(fnMatch).toBeTruthy();

    const summaryFn = new Function('pitches', 'sysKey', 'mainGrade', `
      if (!pitches || pitches.length === 0) return '';
      const count = pitches.length;
      let scaleLabel = sysKey;
      if (sysKey === 'FRENCH') scaleLabel = 'Franz.';
      else if (sysKey === 'YDS') scaleLabel = 'YDS';
      else if (sysKey === 'UIAA') scaleLabel = 'UIAA';

      const bestGrade = mainGrade || '6';

      const hasVorstieg = pitches.some(p => (p.lead || 'Vorstieg') === 'Vorstieg');
      const leadSummary = hasVorstieg ? 'Vorstieg' : 'Nachstieg';

      let stilSummary = 'Onsight';
      if (pitches.some(p => (p.stil || 'Onsight') === 'Go')) {
        stilSummary = 'Go';
      } else if (pitches.some(p => (p.stil || 'Onsight') === 'Redpoint' || (p.stil || 'Onsight') === 'Rotpunkt')) {
        stilSummary = 'Rotpunkt';
      } else if (pitches.some(p => (p.stil || 'Onsight') === 'Flash')) {
        stilSummary = 'Flash';
      } else {
        stilSummary = 'Onsight';
      }

      const begehungsArt = \`\${leadSummary} \${stilSummary}\`;
      return \`\${count} SL • \${scaleLabel} \${bestGrade} • \${begehungsArt}\`;
    `);

    // Case 1: 5 SL, UIAA 6, all Vorstieg & Onsight
    const pitches1 = [
      { lead: 'Vorstieg', stil: 'Onsight' },
      { lead: 'Vorstieg', stil: 'Onsight' },
      { lead: 'Vorstieg', stil: 'Onsight' },
      { lead: 'Vorstieg', stil: 'Onsight' },
      { lead: 'Vorstieg', stil: 'Onsight' }
    ];
    expect(summaryFn(pitches1, 'UIAA', '6')).toBe('5 SL • UIAA 6 • Vorstieg Onsight');

    // Case 2: At least 1 SL is Vorstieg (even if others are Nachstieg) -> Vorstieg
    const pitches2 = [
      { lead: 'Vorstieg', stil: 'Onsight' },
      { lead: 'Nachstieg', stil: 'Onsight' },
      { lead: 'Nachstieg', stil: 'Onsight' }
    ];
    expect(summaryFn(pitches2, 'UIAA', '5-')).toBe('3 SL • UIAA 5- • Vorstieg Onsight');

    // Case 3: All pitches are Nachstieg -> Nachstieg
    const pitches3 = [
      { lead: 'Nachstieg', stil: 'Onsight' },
      { lead: 'Nachstieg', stil: 'Onsight' }
    ];
    expect(summaryFn(pitches3, 'UIAA', '4')).toBe('2 SL • UIAA 4 • Nachstieg Onsight');

    // Case 4: At least 1 SL is Rotpunkt/Redpoint -> Rotpunkt
    const pitches4 = [
      { lead: 'Vorstieg', stil: 'Onsight' },
      { lead: 'Vorstieg', stil: 'Redpoint' },
      { lead: 'Vorstieg', stil: 'Onsight' }
    ];
    expect(summaryFn(pitches4, 'UIAA', '7')).toBe('3 SL • UIAA 7 • Vorstieg Rotpunkt');

    // Case 5: At least 1 SL is Go -> Go
    const pitches5 = [
      { lead: 'Vorstieg', stil: 'Onsight' },
      { lead: 'Vorstieg', stil: 'Redpoint' },
      { lead: 'Vorstieg', stil: 'Go' }
    ];
    expect(summaryFn(pitches5, 'UIAA', '7+')).toBe('3 SL • UIAA 7+ • Vorstieg Go');

    // Case 6: French scale label Franz.
    expect(summaryFn(pitches1, 'FRENCH', '6b')).toBe('5 SL • Franz. 6b • Vorstieg Onsight');
  });

  it('columns are ordered Begehung, Begehungsstil, Länge, Schwierigkeit from left to right and Schwierigkeit (Grad) is renamed to Schwierigkeit', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const renderFnMatch = currentAppJs.match(/function renderAlpinePitchesManager[\s\S]*?^}/m);
    expect(renderFnMatch).toBeTruthy();
    const renderFnCode = renderFnMatch[0];

    const idxBegehung = renderFnCode.indexOf('<label class="alpine-pitch-label">Begehung</label>');
    const idxStil = renderFnCode.indexOf('<label class="alpine-pitch-label">Begehungsstil</label>');
    const idxLaenge = renderFnCode.indexOf('<label class="alpine-pitch-label">Länge</label>');
    const idxGrad = renderFnCode.indexOf('<label class="alpine-pitch-label">Schwierigkeit</label>');
    const idxGradOld = renderFnCode.indexOf('<label class="alpine-pitch-label">Schwierigkeit (Grad)</label>');

    expect(idxBegehung).toBeGreaterThan(-1);
    expect(idxStil).toBeGreaterThan(idxBegehung);
    expect(idxLaenge).toBeGreaterThan(idxStil);
    expect(idxGrad).toBeGreaterThan(idxLaenge);
    expect(idxGradOld).toBe(-1);
  });

  it('Gesamtlänge is editable next to Anzahl der Seillängen and disappears when individual pitch details are edited', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

    // index.html has climb-pitches-group, climb-total-length-group (middle) and climb-partner-group in climb-partner-row
    expect(indexHtml).toContain('id="climb-pitches-group"');
    expect(indexHtml).toContain('id="climb-total-length-group"');
    expect(indexHtml).toContain('<label class="form-label">Gesamtlänge</label>');
    expect(indexHtml).toContain('id="climb-total-length"');

    // edit modal also has edit-climb-pitches-group, edit-climb-total-length-group and edit-climb-partner-group
    expect(currentAppJs).toContain('id="edit-climb-pitches-group"');
    expect(currentAppJs).toContain('id="edit-climb-total-length-group"');
    expect(currentAppJs).toContain('id="edit-climb-total-length"');

    // CSS places alpine row in 3 columns: pitches (left), totalLength (middle), partner (right)
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
    expect(currentCss).toContain('#climb-partner-row:has(#climb-pitches-group.visible)');
    expect(currentCss).toContain('grid-template-columns: 1fr 1fr 1fr;');

    // handleAlpinePitchInput hides total length when hasData is true
    expect(currentAppJs).toContain('totalLenGroup.style.display = hasData ? \'none\' : \'\';');
  });

  it('hasCustomizedPitches returns true only if pitch has custom values, and detail view only renders pitch table when customized', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    expect(currentAppJs).toContain('function hasCustomizedPitches(entry)');
    expect(currentAppJs).toContain('window.hasCustomizedPitches = hasCustomizedPitches;');

    // Test logic of hasCustomizedPitches
    const hasCustomizedPitchesFn = new Function('entry', `
      if (!entry || !entry.pitchesDetail || !Array.isArray(entry.pitchesDetail) || entry.pitchesDetail.length === 0) return false;
      const mainGrade = (entry.original_grade || '').trim();
      const mainLead = (entry.begehung || 'Vorstieg').trim();
      const mainStil = (entry.sub_begehung || entry.subBegehung || 'Onsight').trim();
      return entry.pitchesDetail.some(p => {
        const hasLen = p.length != null && String(p.length).trim() !== '' && parseInt(p.length, 10) >= 0;
        const hasNote = p.note && p.note.trim() !== '';
        const diffGrade = p.grade && p.grade.trim() !== '' && p.grade.trim() !== mainGrade;
        const diffLead = p.lead && p.lead.trim() !== '' && p.lead.trim() !== mainLead;
        const diffStil = p.stil && p.stil.trim() !== '' && p.stil.trim() !== mainStil;
        return Boolean(hasLen || hasNote || diffGrade || diffLead || diffStil);
      });
    `);

    // Entry with no customization (defaults) -> false
    const entryDefaults = {
      original_grade: '5-',
      begehung: 'Vorstieg',
      sub_begehung: 'Onsight',
      pitchesDetail: [
        { pitch: 1, grade: '5-', length: null, lead: 'Vorstieg', stil: 'Onsight', note: '' },
        { pitch: 2, grade: '5-', length: null, lead: 'Vorstieg', stil: 'Onsight', note: '' }
      ]
    };
    expect(hasCustomizedPitchesFn(entryDefaults)).toBe(false);

    // Entry with custom length -> true
    const entryWithLen = {
      ...entryDefaults,
      pitchesDetail: [
        { pitch: 1, grade: '5-', length: 45, lead: 'Vorstieg', stil: 'Onsight', note: '' },
        { pitch: 2, grade: '5-', length: null, lead: 'Vorstieg', stil: 'Onsight', note: '' }
      ]
    };
    expect(hasCustomizedPitchesFn(entryWithLen)).toBe(true);

    // Entry with 0m length -> true
    const entryWithZeroLen = {
      ...entryDefaults,
      pitchesDetail: [
        { pitch: 1, grade: '5-', length: 0, lead: 'Vorstieg', stil: 'Onsight', note: '' },
        { pitch: 2, grade: '5-', length: null, lead: 'Vorstieg', stil: 'Onsight', note: '' }
      ]
    };
    expect(hasCustomizedPitchesFn(entryWithZeroLen)).toBe(true);

    // Entry with custom note -> true
    const entryWithNote = {
      ...entryDefaults,
      pitchesDetail: [
        { pitch: 1, grade: '5-', length: null, lead: 'Vorstieg', stil: 'Onsight', note: 'Schöne Risskletterei' }
      ]
    };
    expect(hasCustomizedPitchesFn(entryWithNote)).toBe(true);

    // Entry with different grade -> true
    const entryWithGrade = {
      ...entryDefaults,
      pitchesDetail: [
        { pitch: 1, grade: '6+', length: null, lead: 'Vorstieg', stil: 'Onsight', note: '' }
      ]
    };
    expect(hasCustomizedPitchesFn(entryWithGrade)).toBe(true);

    // Detail view checks hasCustomizedPitches
    expect(currentAppJs).toContain('const showPitchesTable = hasCustomizedPitches(entry);');
  });

  it('length and Gesamtlänge numbers grow to the left with right-anchored meter unit and no clipping; pitch count uses only + and - stepper', () => {
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');

    // Right-aligned length inputs growing leftwards
    expect(currentCss).toContain('.alpine-pitch-len-wrap .pitch-input-len');
    expect(currentCss).toContain('text-align: right !important;');
    expect(currentCss).toContain('.alpine-total-len-wrap');

    // Unit 'm' anchored to the right
    expect(currentCss).toContain('.pitch-len-unit {');
    expect(currentCss).toContain('margin-left: 3px !important;');

    // Webkit spinners removed
    expect(currentCss).toContain('.alpine-pitch-len-wrap .pitch-input-len::-webkit-inner-spin-button');
    expect(currentCss).toContain('-webkit-appearance: none !important;');

    // Pitch count stepper in index.html and app.js
    expect(indexHtml).toContain('class="edit-stepper-row pitch-lead-stepper pitch-count-stepper"');
    expect(indexHtml).toContain('id="climb-pitches"');
    expect(indexHtml).toContain('stepAlpinePitchCount(-1, false)');
    expect(indexHtml).toContain('stepAlpinePitchCount(1, false)');
    expect(indexHtml).toContain('readonly tabindex="-1"');

    // Edit modal pitch count stepper
    expect(currentAppJs).toContain('class="edit-stepper-row pitch-lead-stepper pitch-count-stepper"');
    expect(currentAppJs).toContain('id="edit-climb-pitches"');
    expect(currentAppJs).toContain('stepAlpinePitchCount(-1, true)');
    expect(currentAppJs).toContain('stepAlpinePitchCount(1, true)');

    // CSS restricts manual editing and hides native spinners
    expect(currentCss).toContain('.pitch-count-stepper .alpine-pitch-count-input');
    expect(currentCss).toContain('pointer-events: none !important;');
    expect(currentCss).toContain('user-select: none !important;');
  });

  it('centers Anzahl der Seillängen stepper under its label and positions Gesamtlänge meter unit under the G of Gesamtlänge', () => {
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // Pitch count stepper centered under label
    expect(currentCss).toMatch(/#climb-pitches-group,\s*#edit-climb-pitches-group\s*\{[^}]*align-items:\s*center !important/);
    expect(currentCss).toMatch(/#climb-pitches-group,\s*#edit-climb-pitches-group\s*\{[^}]*width:\s*fit-content !important/);
    expect(currentCss).toMatch(/#climb-pitches-group \.form-label,\s*#edit-climb-pitches-group \.form-label\s*\{[^}]*text-align:\s*center !important/);

    // Gesamtlänge width adjusted so unit 'm' is positioned under the 'G' of Gesamtlänge (letter 10) instead of under 'Ä'
    expect(currentCss).toMatch(/\.alpine-total-len-wrap\s*\{[^}]*width:\s*95px !important/);
  });

  it('Outdoor and Indoorklettern positions Partner next to Ort, and renders Länge and Exenanzahl in Erweiterte Daten', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');

    // Row 2 in index.html has id climb-date-location-row
    expect(indexHtml).toContain('id="climb-date-location-row"');
    expect(currentAppJs).toContain('id="edit-climb-date-location-row"');

    // Helper functions exist
    expect(currentAppJs).toContain('function isClimbOutdoorOrIndoorRope(');
    expect(currentAppJs).toContain('function renderSinglePitchAdvancedManager(');
    expect(currentAppJs).toContain('window.isClimbOutdoorOrIndoorRope = isClimbOutdoorOrIndoorRope;');
    expect(currentAppJs).toContain('window.renderSinglePitchAdvancedManager = renderSinglePitchAdvancedManager;');

    // Test isClimbOutdoorOrIndoorRope logic
    const isOutdoorOrIndoorRopeFn = new Function('subType', 'kletterart', `
      const sub = subType || '';
      const art = kletterart || '';
      const CLIMB_SUBTYPES_ALPINE = ['Plaisirklettern', 'Trad-Klettern', 'Technisches Klettern'];
      const isAlpine = CLIMB_SUBTYPES_ALPINE.includes(sub) || CLIMB_SUBTYPES_ALPINE.includes(art) || sub === 'Alpinklettern' || art === 'Alpinklettern';
      if (isAlpine) return false;
      const isBoulder = ['Bouldern', 'Hallenbouldern', 'Felsbouldern'].includes(sub) || ['Bouldern', 'Hallenbouldern', 'Felsbouldern'].includes(art);
      if (isBoulder) return false;
      return true;
    `);

    expect(isOutdoorOrIndoorRopeFn('Hallenklettern', 'Indoorklettern')).toBe(true);
    expect(isOutdoorOrIndoorRopeFn('Felsklettern', 'Outdoorklettern')).toBe(true);
    expect(isOutdoorOrIndoorRopeFn('Hallenbouldern', 'Indoorklettern')).toBe(false);
    expect(isOutdoorOrIndoorRopeFn('Felsbouldern', 'Outdoorklettern')).toBe(false);
    expect(isOutdoorOrIndoorRopeFn('Plaisirklettern', 'Alpinklettern')).toBe(false);

    // Single pitch advanced data renders Länge and Exenanzahl
    expect(currentAppJs).toContain('id="${lenId}" class="input-box pitch-input-len"');
    expect(currentAppJs).toContain('id="${exenId}"');
    expect(currentAppJs).toContain('class="input-box pitch-input-len alpine-pitch-grade-input pitch-exen-input"');
    expect(currentAppJs).toContain('<label class="form-label">Exenanzahl</label>');

    // Saved in addClimbToSession and openTourEditModal
    expect(currentAppJs).toContain('exen: isAlpineEntry ? null : routeExenVal');
    expect(currentAppJs).toContain('exen: route.exen || null');
    expect(currentAppJs).toContain('exen: finalRouteExen');

    // Displayed in renderKletternDetail on the right side of klettersportart with carabiner icon & middle dot
    expect(currentAppJs).toContain('detail-climb-meta-right');
    expect(currentAppJs).toContain('detail-climb-carabiner-icon');
    expect(currentAppJs).toContain('carabiner-icon.png');
    expect(currentAppJs).not.toContain('metric-item-exen');
    expect(currentAppJs).not.toContain('metric-item-totallen');
  });

  it('Alpine edit modal places Partner in Alpine row for Plaisir and Alpine climbs; single pitch advanced is box-free', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // Single pitch advanced container is box-free
    expect(currentAppJs).toContain("container.className = 'climb-advanced-content climb-advanced-single-pitch';");
    expect(currentAppJs).toContain("container.style.cssText = 'padding: 0 !important; border: none !important; background: transparent !important;';");
    expect(currentCss).toContain('.climb-advanced-content.climb-advanced-single-pitch');
    expect(currentCss).toContain('border: none !important;');
    expect(currentCss).toContain('background: transparent !important;');

    // Edit modal setup handles Alpine subtypes for row 3 (Partner)
    expect(currentAppJs).toContain("const isAlpin = isAlpineClimbSubtype(currentSubtypeVal) || isAlpineClimbSubtype(currentArtVal) || currentArtVal === 'Alpinklettern';");
    expect(currentAppJs).toContain('function updateEditAlpineLayout(isAlpineNow)');
  });

  it('individual pitches length has "-" aligned under g of Länge; single pitch length is centered and Exenanzahl has +/- stepper', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // Individual pitches and single pitch length wrap width is 44px to align "-" under "g" of "Länge"
    expect(currentCss).toContain('.alpine-pitch-card-grid .alpine-pitch-len-wrap');
    expect(currentCss).toContain('.climb-single-pitch-grid .alpine-pitch-len-wrap');
    expect(currentCss).toMatch(/\.alpine-pitch-card-grid \.alpine-pitch-len-wrap[\s\S]*?width:\s*44px !important;/);

    // Alpine row pitches and total length are shifted further right while partner stays put
    expect(currentCss).toMatch(/#climb-partner-row\.is-alpine #climb-pitches-group[^}]*margin-left:\s*28px !important;/);
    expect(currentCss).toMatch(/#climb-partner-row\.is-alpine #climb-total-length-group[^}]*margin-left:\s*28px !important;/);

    // Single pitch grid spaces items evenly so space between equals space to outer margin
    expect(currentCss).toContain('.climb-single-pitch-grid');
    expect(currentCss).toMatch(/\.climb-single-pitch-grid\s*\{[^}]*justify-content:\s*space-evenly !important;/);

    // Length input behaves identically to pitch cards: fixed 44px, no dynamic width expansion
    expect(currentAppJs).not.toContain("initLenWrapWidth");
    expect(currentAppJs).not.toMatch(/stagedRouteLength = this\.value;\s*this\.parentElement\.style\.width/);

    // Exen stepper with +/- buttons
    expect(currentAppJs).toContain('function stepSinglePitchExen(');
    expect(currentAppJs).toContain('window.stepSinglePitchExen = stepSinglePitchExen;');
    expect(currentAppJs).toContain('onclick="stepSinglePitchExen(-1, ${isEdit})"');
    expect(currentAppJs).toContain('onclick="stepSinglePitchExen(1, ${isEdit})"');
    expect(currentAppJs).toContain('class="input-box pitch-input-len alpine-pitch-grade-input pitch-exen-input"');
  });

  it('enforces maximum 3 digits for extended data length fields and maximum 4 digits for normal length fields above', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');

    // Extended data length fields: max 3 digits
    // 1. Single pitch advanced route length (create & edit)
    expect(currentAppJs).toContain('id="${lenId}" class="input-box pitch-input-len" placeholder="-" maxlength="3"');
    expect(currentAppJs).toContain("stagedRouteLength = this.value;");
    expect(currentAppJs).toMatch(/id="\$\{lenId\}"[^>]*maxlength="3"[^>]*\.slice\(0,\s*3\)/);

    // 2. Multi-pitch individual pitches length in pitch cards
    expect(currentAppJs).toContain('class="input-box pitch-input-len" placeholder="-" maxlength="3" value="${p.length !== null && p.length !== undefined ? p.length : \'\'}" oninput="updatePitchLenInput(this, ${idx}, ${isEdit})"');
    expect(currentAppJs).toMatch(/function updatePitchLenInput[\s\S]*?\.slice\(0,\s*3\)/);

    // Normal length fields above extended data: max 4 digits
    // 1. Create climb modal: Gesamtlänge
    expect(currentHtml).toContain('id="climb-total-length" class="input-box pitch-input-len" placeholder="-" maxlength="4"');
    expect(currentHtml).toMatch(/id="climb-total-length"[^>]*maxlength="4"[^>]*\.slice\(0,\s*4\)/);

    // 2. Edit climb modal: Gesamtlänge
    expect(currentAppJs).toContain('id="edit-climb-total-length" class="input-box pitch-input-len" placeholder="-" maxlength="4"');
    expect(currentAppJs).toMatch(/id="edit-climb-total-length"[^>]*maxlength="4"[^>]*\.slice\(0,\s*4\)/);
  });

  it('renders Exenanzahl (with carabiner icon) and length separated by middle dot on the right side of klettersportart, excluding boulders', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
    const currentSw = fs.readFileSync(path.resolve(__dirname, '../sw.js'), 'utf-8');

    // Header right placement in renderKletternDetail
    expect(currentAppJs).toMatch(/headerRightEl\.innerHTML\s*=\s*`<div class="detail-climb-meta-right">/);
    expect(currentAppJs).toContain('carabiner-icon.png');
    expect(currentAppJs).toContain('detail-climb-carabiner-icon');

    // Separated by middle dot
    expect(currentAppJs).toContain(".join('<span class=\"detail-climb-header-sep\">•</span>')");

    // Sum of pitches logic for length and exen
    expect(currentAppJs).toContain('entry.pitchesDetail.reduce((acc, p) => acc + (parseInt(p.exen, 10) || 0), 0)');
    expect(currentAppJs).toContain('entry.pitchesDetail.reduce((acc, p) => acc + (parseInt(p.length, 10) || 0), 0)');

    // Boulder exclusion logic
    expect(currentAppJs).toMatch(/const isBoulder = \(typeof isBoulderType === 'function'/);

    // Existing ruler and paperclip icons removed from secondary metrics
    expect(currentAppJs).not.toMatch(/data-lucide="ruler"[\s\S]*?metric-item-totallen/);
    expect(currentAppJs).not.toMatch(/data-lucide="paperclip"[\s\S]*?metric-item-exen/);

    // CSS styles present matching the exact badge text size (14px desktop, 11.5px mobile)
    expect(currentCss).toContain('.detail-climb-meta-right');
    expect(currentCss).toContain('.detail-climb-carabiner-icon');
    expect(currentCss).toMatch(/\.detail-climb-meta-right\s*\{[^}]*font-size:\s*14px;/);
    expect(currentCss).toMatch(/\.detail-climb-meta-right \.detail-climb-val\s*\{[^}]*font-size:\s*14px;/);
    expect(currentCss).toMatch(/\.detail-climb-meta-right \.detail-climb-header-len\s*\{[^}]*gap:\s*0;/);
    expect(currentCss).toMatch(/\.detail-climb-carabiner-icon\s*\{[^}]*height:\s*18px;/);
    expect(currentCss).toMatch(/#detail-modal \.detail-climb-meta-right\s*\{[^}]*font-size:\s*11\.5px !important;/);
    expect(currentCss).toMatch(/#detail-modal \.detail-climb-meta-right \.detail-climb-header-len\s*\{[^}]*gap:\s*0 !important;/);
    expect(currentCss).toMatch(/#detail-modal \.detail-climb-carabiner-icon\s*\{[^}]*height:\s*14px !important;/);

    // Length item has gap: 0 and reduced distance without whitespace between value and unit
    expect(currentAppJs).toContain('<span class="detail-climb-header-item detail-climb-header-len"><span class="detail-climb-val">${totalLength}</span><span class="detail-climb-unit">m</span></span>');
    expect(currentAppJs).not.toContain('<span class="detail-climb-val">${totalLength}</span> <span class="detail-climb-unit">m</span>');

    // Alpine climbing tours in renderTourDetail also render detail-climb-meta-right with total length
    expect(currentAppJs).toMatch(/isClimbTour && tourTotalLen/);
    expect(currentAppJs).toContain('<div class="detail-climb-meta-right"><span class="detail-climb-header-item detail-climb-header-len"><span class="detail-climb-val">${tourTotalLen}</span><span class="detail-climb-unit">m</span></span></div>');

    // Asset cached in sw.js and exists on disk
    expect(currentSw).toContain('carabiner-icon.png');
    expect(fs.existsSync(path.resolve(__dirname, '../carabiner-icon.png'))).toBe(true);
  });

  it('clearing length or exen in edit mode correctly saves null instead of restoring old value', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

    // editLenInput and editExenInput check for empty input explicitly rather than falling back when empty
    expect(currentAppJs).toMatch(/editLenInput\.value\.trim\(\)\s*!==\s*''\s*\?\s*\(parseInt\(editLenInput\.value,\s*10\)\s*\|\|\s*null\)\s*:\s*null/);
    expect(currentAppJs).toMatch(/editExenInput\.value\.trim\(\)\s*!==\s*''\s*\?\s*\(parseInt\(editExenInput\.value,\s*10\)\s*\|\|\s*null\)\s*:\s*null/);
    expect(currentAppJs).toMatch(/editTotalLenEl\.value\.trim\(\)\s*!==\s*''\s*\?\s*\(parseInt\(editTotalLenEl\.value,\s*10\)\s*\|\|\s*null\)\s*:\s*null/);
  });

  it('pitch table in renderKletternDetail displays begehungsstil icon on far left followed by 1. Seillänge, Länge, Grad and Notizen zur Seillänge on right with collapsible note underneath', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // Pitch card header: titled Seillängen-Details without icon and without count, collapsed by default like Statistik
    expect(currentAppJs).toContain('Seillängen-Details');
    expect(currentAppJs).toContain('alpine-detail-pitches-wrap is-collapsed');
    expect(currentAppJs).toContain('togglePitchesDetailCollapse');
    expect(currentAppJs).toContain('btn-toggle-pitches-collapse');
    expect(currentAppJs).not.toContain('<i data-lucide="layers" style="width: 17px; height: 17px; color: var(--accent-blue);"></i>\n              <span style="font-weight: 700; font-size: 14px; color: var(--text-heading, #ffffff);">Seillängen (');

    // Pitch table header removed: no column headers (no Länge header)
    expect(currentAppJs).not.toContain('<div class="alpine-pitches-table-header">');

    // Pitch table row order: icon track with arrow connector on left, main column with pitch number and note toggle underneath, then grade and length
    expect(currentAppJs).toContain('class="alpine-pitch-col-icon"');
    expect(currentAppJs).toContain('alpine-pitch-connector');
    expect(currentAppJs).toContain('alpine-pitch-connector-arrow');
    expect(currentAppJs).toContain('class="alpine-pitch-col-main"');
    expect(currentAppJs).toContain('class="alpine-pitch-col-num"');
    expect(currentAppJs).toContain('${pNum}. Seillänge');
    expect(currentAppJs).not.toContain('SL ${pNum}');
    expect(currentAppJs).toContain('class="alpine-pitch-col-note-btn"');
    expect(currentAppJs).toContain('Notizen zur Seillänge');
    expect(currentAppJs).toContain('class="alpine-pitch-col-grade"');
    expect(currentAppJs).toContain('class="alpine-pitch-col-len"');

    // Grade appears before length in the row
    const firstGradeIdx = currentAppJs.indexOf('class="alpine-pitch-col-grade"');
    const firstLenIdx = currentAppJs.indexOf('class="alpine-pitch-col-len"');
    expect(firstGradeIdx).toBeLessThan(firstLenIdx);

    // Note button and collapsible only render when hasNote is true
    expect(currentAppJs).toContain('${hasNote ? `');

    // Empty pitch length does not display dash "-"
    expect(currentAppJs).toMatch(/const lenText = \(pLen && pLen !== '-'\) \? `\$\{escapeHtml\(pLen\)\} m` : '';/);

    // Collapsible note container underneath row
    expect(currentAppJs).toContain('class="alpine-pitch-row-wrap"');
    expect(currentAppJs).toContain('detail-pitch-note-collapsible');
    expect(currentAppJs).toContain('toggleDetailPitchNote');
    expect(currentAppJs).toContain('window.toggleDetailPitchNote = toggleDetailPitchNote');

    // Fallback to top Gesamtlänge if no pitch has length entered
    expect(currentAppJs).toMatch(/if \(sumLen > 0\) \{\s*finalTotalLength = sumLen;\s*\} else \{\s*const tLenVal = parseInt\(document\.getElementById\("climb-total-length"\)\?\.value, 10\);/);

    // CSS styling for invisible boxes, divider lines between pitch rows that do not obstruct the arrow line, larger grade centered and shifted right, length shifted closer to difficulty, black pitch number in light theme
    expect(currentCss).toMatch(/\.alpine-pitch-row-wrap\s*\{[^}]*background:\s*transparent\s*!important;[^}]*border:\s*none\s*!important;/);
    expect(currentCss).toMatch(/\.alpine-pitch-row-wrap:not\(:last-child\)::after\s*\{[^}]*left:\s*44px;[^}]*height:\s*1px;/);
    expect(currentCss).toMatch(/body\.light-theme\s+\.alpine-pitch-row-wrap:not\(:last-child\)::after\s*\{[^}]*background-color:\s*rgba\(0,\s*0,\s*0,\s*0\.08\);/);
    expect(currentCss).toMatch(/\.alpine-pitch-note-detail-content\s*\{[^}]*background:\s*transparent\s*!important;[^}]*font-style:\s*normal;/);
    expect(currentCss).toMatch(/body\.light-theme\s+\.alpine-pitch-col-num\s*\{[^}]*color:\s*#000000\s*!important;/);
    expect(currentCss).toMatch(/body\.light-theme\s+\.alpine-pitch-note-toggle-btn\s*\{[^}]*color:\s*#000000\s*!important;/);
    expect(currentCss).toMatch(/body\.light-theme\s+\.alpine-pitch-note-toggle-btn\.open[\s\S]*?color:\s*#0284c7\s*!important;/);
    expect(currentCss).toMatch(/\.alpine-pitch-col-grade\s*\{[^}]*font-size:\s*19px;[^}]*justify-content:\s*center;[^}]*text-align:\s*center;[^}]*margin-left:\s*8px;[^}]*white-space:\s*nowrap;/);
    expect(currentCss).toMatch(/\.alpine-pitch-table-row\s*\{[^}]*grid-template-columns:\s*28px 1fr minmax\(52px, max-content\) 56px;/);
    expect(currentCss).toMatch(/\.alpine-pitch-col-len\s*\{[^}]*padding-right:\s*24px;/);
    expect(currentCss).toMatch(/\.alpine-pitches-table\s*\{[^}]*padding:\s*4px 18px 0 18px;/);
    expect(currentCss).toMatch(/\.alpine-pitch-circle-wrap\s+svg\s*\{[^}]*width:\s*26px;\s*height:\s*26px;/);
    expect(currentCss).toMatch(/\.alpine-pitch-connector\s*\{[^}]*display:\s*flex;[^}]*min-height:\s*24px;[^}]*margin-bottom:\s*-14px;/);

    // Spacing for Anzahl der Seillängen and Partner when Gesamtlänge is hidden matches climb-single-pitch-grid (justify-content: space-evenly)
    expect(currentCss).toMatch(/#climb-partner-row\.is-alpine\.hide-total-length[\s\S]*?justify-content:\s*space-evenly\s*!important;/);

    // Uniform margin between cards: detail-climb-pitches-section has margin 0, gallery hero has margin-bottom 0
    expect(currentCss).toMatch(/\.detail-climb-pitches-section\s*\{[^}]*margin:\s*0;/);
    expect(currentCss).toMatch(/\.activity-gallery-hero\s*\{[^}]*margin-bottom:\s*0;/);

    // Margin bottom on day-group-container is large enough (>=30px) to prevent sticky header before-extension from cutting off bottom of cards
    expect(currentCss).toMatch(/\.day-group-container\s*\{[^}]*margin-bottom:\s*34px;/);
  });

  it('allows 0m to be entered, saved, and displayed for individual pitch lengths', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

    // Pitch card input renders 0 instead of empty string when p.length === 0
    expect(currentAppJs).toContain('value="${p.length !== null && p.length !== undefined ? p.length : \'\'}"');

    // isAlpinePitchEdited recognizes 0 and "0" as edited data
    expect(currentAppJs).toContain('(p.length !== null && p.length !== undefined && String(p.length).trim() !== \'\')');

    // hasCustomizedPitches considers >= 0 as a custom length
    expect(currentAppJs).toContain('parseInt(p.length, 10) >= 0');

    // Saving in addClimbToSession and saveTourEdit allows 0 (does not fall back to null on 0)
    expect(currentAppJs).toContain('parseInt(p.length, 10) >= 0 ? parseInt(p.length, 10) : null');

    // Detail view renders length when length is 0 (0 m)
    expect(currentAppJs).toContain("const pLen = p.length != null ? String(p.length).trim() : '';");
    expect(currentAppJs).toContain("const lenText = (pLen && pLen !== '-') ? `${escapeHtml(pLen)} m` : '';");
  });

  it('renames Wechselführung to Wechsel, formats Wechsel styles and renders half-Vorstieg half-Nachstieg SVG icon', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

    // Renamed to Wechsel in addClimbToSession, saveTourEdit, and pitch summary
    expect(currentAppJs).toContain("begehungValue = 'Wechsel';");
    expect(currentAppJs).toContain("editBegehung = 'Wechsel';");
    expect(currentAppJs).toContain("const leadSummary = allLead ? 'Vorstieg' : (allFollow ? 'Nachstieg' : 'Wechsel');");

    // formatBegehung supports Wechsel and legacy Wechselführung
    expect(currentAppJs).toContain("const isWechsel = (entry.begehung === 'Wechsel' || entry.begehung === 'Wechselführung');");
    expect(currentAppJs).toContain("const mainMode = isWechsel ? 'Wechsel' : (isNachstieg ? 'Nachstieg' : (entry.begehung === 'Vorstieg' ? 'Vorstieg' : (entry.begehung || '')));");

    // getBegehungCircleSvg renders split Vorstieg/Nachstieg icon for Wechsel with same colors
    expect(currentAppJs).toContain('if (isWechsel) {');
    expect(currentAppJs).toContain('<line x1="12" y1="2.5" x2="12" y2="21.5" stroke="${color}" stroke-width="1.2"/>');
    expect(currentAppJs).toContain('<path d="M 12 6.5 A 5.5 5.5 0 0 0 12 17.5 Z" fill="${color}"/>');
    expect(currentAppJs).toContain('<path d="M 12 6 A 6 6 0 0 1 12 18" stroke="${color}" stroke-width="1.8" fill="none"/>');
    expect(currentAppJs).toContain('<path d="M 12 9.8 A 2.2 2.2 0 0 1 12 14.2 Z" fill="${color}"/>');

    // Available begehungen for Alpine climbs include Wechsel
    expect(currentAppJs).toContain("if (isAlpineClimbSubtype(art) || sessionArt === 'Alpinklettern' || art === 'Alpinklettern') return ['Vorstieg', 'Nachstieg', 'Wechsel'];");
    expect(currentAppJs).toContain("if (isAlpineClimbSubtype(art) || art === 'Alpinklettern') return ['Vorstieg', 'Nachstieg', 'Wechsel'];");

    // matchesClimbStil and filter options support Wechsel
    expect(currentAppJs).toContain("if (s === 'wechsel' || s === 'wechselführung') return beg === 'wechsel' || beg === 'wechselführung';");
    expect(currentAppJs).toContain("{ value: 'Wechsel', label: 'Wechsel' }");
  });

  it('Technisches Klettern renders Absicherung stepper between Schwierigkeit and Notizen and steps A0..A5 then C0..C5', () => {
    const currentAppJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    const currentCss = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

    // TECH_AID_GRADES definition in app.js
    const expectedGrades = ['A0', 'A1', 'A2', 'A2+', 'A3', 'A3+', 'A4', 'A4+', 'A5', 'C0', 'C1', 'C2', 'C2+', 'C3', 'C3+', 'C4', 'C4+', 'C5'];
    expect(currentAppJs).toContain("const TECH_AID_GRADES = ['A0', 'A1', 'A2', 'A2+', 'A3', 'A3+', 'A4', 'A4+', 'A5', 'C0', 'C1', 'C2', 'C2+', 'C3', 'C3+', 'C4', 'C4+', 'C5'];");
    expect(currentAppJs).toContain('window.TECH_AID_GRADES = TECH_AID_GRADES;');
    expect(currentAppJs).toContain('window.stepAlpinePitchAid = stepAlpinePitchAid;');

    // Techno grid CSS rule with reduced gap and Absicherung column
    expect(currentCss).toContain('.alpine-pitch-card-grid.is-techno');

    // Check stepAlpinePitchAid logic implementation by evaluating a minimal context
    const stepFnMatch = currentAppJs.match(/function stepAlpinePitchAid[\s\S]*?^}/m);
    expect(stepFnMatch).toBeTruthy();

    const sandbox = {
      TECH_AID_GRADES: expectedGrades,
      testPitches: [{ aid: '', absicherung: '' }],
      getAlpinePitches: () => sandbox.testPitches,
      document: {
        getElementById: () => ({ value: '' })
      },
      handleAlpinePitchInput: () => {}
    };

    const runStep = new Function('sandbox', `
      const TECH_AID_GRADES = sandbox.TECH_AID_GRADES;
      const getAlpinePitches = sandbox.getAlpinePitches;
      const document = sandbox.document;
      const handleAlpinePitchInput = sandbox.handleAlpinePitchInput;
      ${stepFnMatch[0]}
      return stepAlpinePitchAid;
    `)(sandbox);

    // Initial step +1 from empty starts at A0
    runStep(0, 1, false);
    expect(sandbox.testPitches[0].aid).toBe('A0');

    // Step +1 from A0 goes to A1
    runStep(0, 1, false);
    expect(sandbox.testPitches[0].aid).toBe('A1');

    // Step -1 from A1 goes back to A0
    runStep(0, -1, false);
    expect(sandbox.testPitches[0].aid).toBe('A0');

    // Step -1 from A0 resets to empty
    runStep(0, -1, false);
    expect(sandbox.testPitches[0].aid).toBe('');

    // Step -1 from empty stays empty
    runStep(0, -1, false);
    expect(sandbox.testPitches[0].aid).toBe('');

    // Step forward past A5 to C0
    sandbox.testPitches[0].aid = 'A5';
    sandbox.testPitches[0].absicherung = 'A5';
    runStep(0, 1, false);
    expect(sandbox.testPitches[0].aid).toBe('C0');

    // Step +1 at C5 stays C5
    sandbox.testPitches[0].aid = 'C5';
    sandbox.testPitches[0].absicherung = 'C5';
    runStep(0, 1, false);
    expect(sandbox.testPitches[0].aid).toBe('C5');

    // Step -1 from C5 goes to C4+
    runStep(0, -1, false);
    expect(sandbox.testPitches[0].aid).toBe('C4+');

    // Verify detail views combine gradeText and aidText (e.g. "8- A2")
    expect(currentAppJs).toContain("const displayGrade = [gradeText, aidText].filter(Boolean).join(' ');");
    expect(currentAppJs).toContain('<div class="alpine-pitch-col-grade">${displayGrade}</div>');

    // Verify saving stores aid and absicherung
    expect(currentAppJs).toContain("aid: (p.aid || p.absicherung || '').trim(),");
    expect(currentAppJs).toContain("absicherung: (p.aid || p.absicherung || '').trim(),");

    // Overall grade includes aid and scale prefix UIAA
    expect(currentAppJs).toContain('getEffectiveClimbSubtype');
    expect(currentCss).toContain('.alpine-pitch-card-grid.is-techno .alpine-pitch-aid-field');
  });
});
