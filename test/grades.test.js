import { describe, it, expect } from 'vitest';
import Grades from '../grades.js';

describe('SPORTDEX Grades Engine & Canonical IRCRA Score System', () => {
  it('Exports all required systems and tables', () => {
    expect(Grades.SYSTEMS).toBeDefined();
    expect(Grades.SYSTEMS.UIAA).toBe('UIAA');
    expect(Grades.SYSTEMS.FRENCH).toBe('FRENCH');
    expect(Grades.SYSTEMS.YDS).toBe('YDS');
    expect(Grades.SYSTEMS.FB).toBe('FB');
    expect(Grades.SYSTEMS.V_SCALE).toBe('V_SCALE');
    expect(Grades.SYSTEMS.SAXON).toBeUndefined();
    expect(Grades.SYSTEMS.EWBANK).toBeUndefined();
  });

  it('Every table has unique grades and strictly monotonically increasing canonical scores', () => {
    const tableKeys = ['UIAA', 'FRENCH', 'YDS', 'FB', 'V_SCALE'];
    tableKeys.forEach(sys => {
      const table = Grades.TABLES[sys];
      expect(table).toBeDefined();
      expect(table.length).toBeGreaterThan(10);

      const gradesSet = new Set();
      for (let i = 0; i < table.length; i++) {
        const item = table[i];
        expect(item.grade).toBeTruthy();
        expect(typeof item.score).toBe('number');
        expect(item.score).toBeGreaterThan(0);
        expect(item.band).toMatch(/Anfänger|Fortgeschritten|Erfahren|Experte|Elite/);

        // Unique grade string check
        expect(gradesSet.has(item.grade.toUpperCase())).toBe(false);
        gradesSet.add(item.grade.toUpperCase());

        // Strictly monotonically increasing check
        if (i > 0) {
          expect(item.score).toBeGreaterThan(table[i - 1].score);
        }
      }
    });
  });

  it('UIAA table is gapless from 1- to 12+ with intermediate transition grades starting only from 7+/8-', () => {
    const uiaa = Grades.UIAA_GRADES.map(g => g.grade);
    expect(uiaa[0]).toBe('1-');
    expect(uiaa).toContain('6-');
    expect(uiaa).toContain('6');
    expect(uiaa).toContain('6+');
    expect(uiaa).not.toContain('6+/7-');
    expect(uiaa).not.toContain('5+/6-');
    expect(uiaa).not.toContain('4+/5-');
    expect(uiaa).not.toContain('3+/4-');
    expect(uiaa).not.toContain('2+/3-');
    expect(uiaa).not.toContain('1+/2-');
    expect(uiaa).toContain('7-');
    expect(uiaa).toContain('7');
    expect(uiaa).toContain('7+');
    expect(uiaa).toContain('7+/8-');
    expect(uiaa).toContain('8-');
    expect(uiaa).toContain('8');
    expect(uiaa).toContain('8+');
    expect(uiaa).toContain('8+/9-');
    expect(uiaa).toContain('9-');
    expect(uiaa).toContain('9+/10-');
    expect(uiaa).toContain('12-');
    expect(uiaa).toContain('12');
    expect(uiaa).toContain('12+');
  });

  it('French table is gapless from 1 to 9c with intermediate suffixes', () => {
    const fr = Grades.FRENCH_GRADES.map(g => g.grade);
    expect(fr[0]).toBe('1');
    expect(fr).toContain('3');
    expect(fr).toContain('4a');
    expect(fr).toContain('5a');
    expect(fr).toContain('5a+');
    expect(fr).toContain('5b');
    expect(fr).toContain('5b+');
    expect(fr).toContain('5c');
    expect(fr).toContain('5c+');
    expect(fr).toContain('6a');
    expect(fr).toContain('6a+');
    expect(fr).toContain('6b');
    expect(fr).toContain('6b+');
    expect(fr).toContain('6c');
    expect(fr).toContain('6c+');
    expect(fr).toContain('9a');
    expect(fr).toContain('9b');
    expect(fr).toContain('9c');
  });

  it('YDS table is gapless from 5.4 to 5.15d', () => {
    const yds = Grades.YDS_GRADES.map(g => g.grade);
    expect(yds[0]).toBe('5.4');
    expect(yds).toContain('5.9');
    expect(yds).toContain('5.10a');
    expect(yds).toContain('5.10b');
    expect(yds).toContain('5.10c');
    expect(yds).toContain('5.10d');
    expect(yds).toContain('5.11a');
    expect(yds).toContain('5.15d');
  });

  it('Fontainebleau boulder table is gapless from 3 to 9A', () => {
    const fb = Grades.FB_GRADES.map(g => g.grade);
    expect(fb[0]).toBe('3');
    expect(fb).toContain('4');
    expect(fb).toContain('5+');
    expect(fb).toContain('6A');
    expect(fb).toContain('6A+');
    expect(fb).toContain('6B');
    expect(fb).toContain('6B+');
    expect(fb).toContain('6C');
    expect(fb).toContain('6C+');
    expect(fb).toContain('7A');
    expect(fb).toContain('8A');
    expect(fb).toContain('9A');
  });

  it('V-Scale table is gapless from VB to V17', () => {
    const v = Grades.V_SCALE_GRADES.map(g => g.grade);
    expect(v[0]).toBe('VB');
    expect(v).toContain('V0-');
    expect(v).toContain('V0');
    expect(v).toContain('V0+');
    expect(v).toContain('V1');
    expect(v).toContain('V2');
    expect(v).toContain('V10');
    expect(v).toContain('V17');
    expect(v.length).toBe(21); // VB, V0-, V0, V0+, V1..V17
  });

  it('System detection identifies grade formats correctly', () => {
    expect(Grades.detectSystem('V4', 'Bouldern')).toBe('V_SCALE');
    expect(Grades.detectSystem('6B+', 'Bouldern')).toBe('FB');
    expect(Grades.detectSystem('6b+', 'Hallenklettern')).toBe('FRENCH');
    expect(Grades.detectSystem('7+', 'Felsklettern')).toBe('UIAA');
    expect(Grades.detectSystem('5.11a', 'Felsklettern')).toBe('YDS');
  });

  it('normalizeLegacyEntry preserves all metadata and upgrades old climbing entries losslessly', () => {
    const legacy = {
      id: 1001,
      date: '2025-06-12',
      kletterart: 'Hallenklettern',
      routeName: 'Super Crack',
      uiaa: '7+',
      franz: '6b+',
      band: 'Fortgeschritten',
      begehung: 'Vorstieg',
      subBegehung: 'Onsight',
      partner: 'Lisa',
      location: 'Kletterzentrum Innsbruck',
      remark: 'Schöner Riss',
      images: ['data:image/png;base64,abc']
    };

    const normalized = Grades.normalizeLegacyEntry(legacy);

    // Metadata unchanged
    expect(normalized.id).toBe(1001);
    expect(normalized.date).toBe('2025-06-12');
    expect(normalized.kletterart).toBe('Hallenklettern');
    expect(normalized.routeName).toBe('Super Crack');
    expect(normalized.partner).toBe('Lisa');
    expect(normalized.location).toBe('Kletterzentrum Innsbruck');
    expect(normalized.remark).toBe('Schöner Riss');
    expect(normalized.images).toEqual(['data:image/png;base64,abc']);

    // New architecture fields added
    expect(normalized.original_system).toBe('UIAA');
    expect(normalized.original_grade).toBe('7+');
    expect(typeof normalized.canonical_score).toBe('number');
    expect(normalized.canonical_score).toBeGreaterThan(12);
    expect(normalized.canonical_score).toBeLessThan(14);
  });

  it('normalizeLegacyEntry correctly handles boulder legacy entries with V-Scale', () => {
    const legacyBoulder = {
      id: 1002,
      kletterart: 'Bouldern',
      routeName: 'Dyno King',
      uiaa: 'V5',
      franz: '6c',
      begehung: 'Flash'
    };

    const norm = Grades.normalizeLegacyEntry(legacyBoulder);
    expect(norm.original_system).toBe('V_SCALE');
    expect(norm.original_grade).toBe('V5');
    expect(norm.canonical_score).toBeGreaterThan(16);
  });

  it('formatGrade respects preferred system and converts cleanly without original note in detail view', () => {
    const entryUiaa = {
      original_system: 'UIAA',
      original_grade: '7+',
      canonical_score: 13.2,
      kletterart: 'Hallenklettern'
    };

    // When user prefers UIAA: shows direct original
    expect(Grades.formatGrade(entryUiaa, { climbScale: 'UIAA' }, false)).toBe('7+');
    expect(Grades.formatGrade(entryUiaa, { climbScale: 'UIAA' }, true)).toBe('UIAA 7+');

    // When user prefers French: preview card (false) converts to 6b+ without orig note
    const formattedFr = Grades.formatGrade(entryUiaa, { climbScale: 'FRENCH' }, false);
    expect(formattedFr).toBe('6b+');
    expect(formattedFr).not.toContain('orig.');

    // Detail view (true) also hides original grade note when systems differ
    const formattedFrDetail = Grades.formatGrade(entryUiaa, { climbScale: 'FRENCH' }, true);
    expect(formattedFrDetail).toBe('FR 6b+');
    expect(formattedFrDetail).not.toContain('orig.');

    // Multipitch with aid grade (e.g. A0 in pitchesDetail or aid field)
    const entryWithAid = {
      original_system: 'UIAA',
      original_grade: '5-',
      canonical_score: 6.5,
      kletterart: 'Alpinklettern',
      pitchesDetail: [
        { pitch: 1, grade: '5-', aid: 'A0' },
        { pitch: 2, grade: '4', aid: '' }
      ]
    };
    expect(Grades.formatGrade(entryWithAid, { climbScale: 'UIAA' }, false)).toBe('5- A0');
    expect(Grades.formatGrade(entryWithAid, { climbScale: 'UIAA' }, true)).toBe('UIAA 5- A0');
  });

  it('correctly handles intermediate and slash grades like 7+/8-, 8+/9-, V3/4', () => {
    // 7+ is 13.2, 8- is 14.6 -> midpoint 13.9 -> YDS 5.11b, French 6c, Band Erfahren
    const score = Grades.gradeToScore('7+/8-', 'UIAA', false);
    expect(score).toBeCloseTo(13.9, 1);

    const norm = Grades.normalizeLegacyEntry({
      kletterart: 'Hallenklettern',
      uiaa: '7+/8-',
      original_grade: '7+/8-',
      original_system: 'UIAA',
      canonical_score: 8.0 // legacy bug had set it to 8.0 (5.9)
    });
    expect(norm.canonical_score).toBeCloseTo(13.9, 1);
    expect(norm.band).toBe('Erfahren');

    // Converted to YDS for card preview (false): must be 5.11b, without "(orig. 7+/8-)"
    const ydsDisplay = Grades.formatGrade(norm, { climbScale: 'YDS' }, false);
    expect(ydsDisplay).toBe('5.11b');

    // Other slash grades
    expect(Grades.gradeToScore('8+/9-', 'UIAA', false)).toBeGreaterThan(17.0);
    expect(Grades.gradeToScore('V3/4', 'V_SCALE', true)).toBeGreaterThan(9.0);
    expect(Grades.gradeToScore('8a/8a+', 'FRENCH', false)).toBeCloseTo(22.5, 1);
  });

  it('suggestSystemFromLocation provides intelligent defaults based on region/country', () => {
    expect(Grades.suggestSystemFromLocation('Arco, Italien', 'Felsklettern')).toBe('FRENCH');
    expect(Grades.suggestSystemFromLocation('Céüse, France', 'Felsklettern')).toBe('FRENCH');
    expect(Grades.suggestSystemFromLocation('Yosemite Valley, USA', 'Alpinklettern')).toBe('YDS');
    expect(Grades.suggestSystemFromLocation('Tivoli Innsbruck, Österreich', 'Hallenklettern')).toBe('UIAA');
    expect(Grades.suggestSystemFromLocation('Fontainebleau', 'Bouldern')).toBe('FB');
    expect(Grades.suggestSystemFromLocation('Bishop, USA', 'Bouldern')).toBe('V_SCALE');
  });

  it('V-Scale displays cleanly as V4 or V5 without redundant " V" suffix', () => {
    const entryV4 = {
      kletterart: 'Bouldern',
      original_system: 'V_SCALE',
      original_grade: 'V4',
      canonical_score: 16.5
    };
    const entryV5 = {
      kletterart: 'Bouldern',
      original_system: 'V_SCALE',
      original_grade: 'V5',
      canonical_score: 17.6
    };

    // Card preview
    expect(Grades.formatGrade(entryV4, { boulderScale: 'V_SCALE' }, false)).toBe('V4');
    expect(Grades.formatGrade(entryV5, { boulderScale: 'V_SCALE' }, false)).toBe('V5');

    // Detail modal: must be "V4" and "V5", NOT "V4 V" or "V5 V"
    expect(Grades.formatGrade(entryV4, { boulderScale: 'V_SCALE' }, true)).toBe('V4');
    expect(Grades.formatGrade(entryV5, { boulderScale: 'V_SCALE' }, true)).toBe('V5');

    // Converted to V-Scale from Fb
    const entryFb6C = {
      kletterart: 'Bouldern',
      original_system: 'FB',
      original_grade: '6C',
      canonical_score: 16.8
    };
    const convertedToV = Grades.formatGrade(entryFb6C, { boulderScale: 'V_SCALE' }, true);
    expect(convertedToV).toBe('V4');
    expect(convertedToV).not.toMatch(/V4\s+V\b/);
    expect(convertedToV).not.toContain('orig.');
  });

  it('normalizeSystemKey and isBoulderType correctly handle German bouldering variants and V-Skala', () => {
    expect(Grades.isBoulderType('Hallenbouldern')).toBe(true);
    expect(Grades.isBoulderType('Felsbouldern')).toBe(true);
    expect(Grades.isBoulderType('Bouldern')).toBe(true);
    expect(Grades.isBoulderType('Hallenklettern')).toBe(false);

    expect(Grades.normalizeSystemKey('V-Skala', true)).toBe('V_SCALE');
    expect(Grades.normalizeSystemKey('v-skala', true)).toBe('V_SCALE');
    expect(Grades.normalizeSystemKey('V-Skala (Hueco)', true)).toBe('V_SCALE');
    expect(Grades.normalizeSystemKey('V_SKALA', true)).toBe('V_SCALE');
    expect(Grades.normalizeSystemKey('V_SCALE', true)).toBe('V_SCALE');
    expect(Grades.normalizeSystemKey('V-Scale', true)).toBe('V_SCALE');
    expect(Grades.normalizeSystemKey('FB', true)).toBe('FB');
    expect(Grades.normalizeSystemKey('Fontainebleau (Fb)', true)).toBe('FB');
  });
});
