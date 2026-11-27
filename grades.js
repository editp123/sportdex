/**
 * SPORTDEX GRADES ENGINE (IRCRA CANONICAL SCALE)
 * -------------------------------------------------------------
 * Vollständige, lückenlose Schwierigkeits-Tabellen für Seilklettern
 * und Bouldern mit kontinuierlicher Referenzskala (IRCRA 1.0 - 33.0).
 */

(function(global) {
  'use strict';

  // System-Keys
  const SYSTEMS = {
    // Seilklettern
    UIAA: 'UIAA',
    FRENCH: 'FRENCH',
    YDS: 'YDS',
    // Bouldern
    FB: 'FB',
    V_SCALE: 'V_SCALE'
  };

  const SYSTEM_METADATA = {
    UIAA:    { id: 'UIAA',    name: 'UIAA',                short: 'UIAA', isBoulder: false },
    FRENCH:  { id: 'FRENCH',  name: 'Französisch',         short: 'FR',   isBoulder: false },
    YDS:     { id: 'YDS',     name: 'YDS (USA)',           short: 'YDS',  isBoulder: false },
    FB:      { id: 'FB',      name: 'Fontainebleau (Fb)',  short: 'Fb',   isBoulder: true },
    V_SCALE: { id: 'V_SCALE', name: 'V-Skala',             short: 'V',    isBoulder: true }
  };

  // 1. SEILKLETTERN: UIAA (1 bis 12+, durchgehend -, glatt, +, Zwischengrade ab 7+/8-)
  const UIAA_GRADES = [
    { grade: '1-',     score: 0.7,   band: 'Anfänger' },
    { grade: '1',      score: 1.0,   band: 'Anfänger' },
    { grade: '1+',     score: 1.4,   band: 'Anfänger' },
    { grade: '2-',     score: 1.7,   band: 'Anfänger' },
    { grade: '2',      score: 2.0,   band: 'Anfänger' },
    { grade: '2+',     score: 2.4,   band: 'Anfänger' },
    { grade: '3-',     score: 2.7,   band: 'Anfänger' },
    { grade: '3',      score: 3.0,   band: 'Anfänger' },
    { grade: '3+',     score: 3.4,   band: 'Anfänger' },
    { grade: '4-',     score: 3.8,   band: 'Anfänger' },
    { grade: '4',      score: 4.5,   band: 'Anfänger' },
    { grade: '4+',     score: 5.5,   band: 'Anfänger' },
    { grade: '5-',     score: 6.5,   band: 'Anfänger' },
    { grade: '5',      score: 7.3,   band: 'Anfänger' },
    { grade: '5+',     score: 8.0,   band: 'Anfänger' },
    { grade: '6-',     score: 8.7,   band: 'Fortgeschritten' },
    { grade: '6',      score: 9.3,   band: 'Fortgeschritten' },
    { grade: '6+',     score: 10.3,  band: 'Fortgeschritten' },
    { grade: '7-',     score: 11.2,  band: 'Fortgeschritten' },
    { grade: '7',      score: 12.2,  band: 'Fortgeschritten' },
    { grade: '7+',     score: 13.2,  band: 'Fortgeschritten' },
    { grade: '7+/8-',  score: 13.9,  band: 'Erfahren' },
    { grade: '8-',     score: 14.6,  band: 'Erfahren' },
    { grade: '8',      score: 15.8,  band: 'Erfahren' },
    { grade: '8+',     score: 17.1,  band: 'Erfahren' },
    { grade: '8+/9-',  score: 17.85, band: 'Erfahren' },
    { grade: '9-',     score: 18.6,  band: 'Erfahren' },
    { grade: '9',      score: 19.8,  band: 'Erfahren' },
    { grade: '9+',     score: 21.1,  band: 'Erfahren' },
    { grade: '9+/10-', score: 21.85, band: 'Experte' },
    { grade: '10-',    score: 22.6,  band: 'Experte' },
    { grade: '10',     score: 23.9,  band: 'Experte' },
    { grade: '10+',    score: 25.1,  band: 'Experte' },
    { grade: '10+/11-',score: 25.85, band: 'Experte' },
    { grade: '11-',    score: 26.6,  band: 'Elite' },
    { grade: '11',     score: 27.9,  band: 'Elite' },
    { grade: '11+',    score: 29.1,  band: 'Elite' },
    { grade: '11+/12-',score: 29.95, band: 'Elite' },
    { grade: '12-',    score: 30.8,  band: 'Elite' },
    { grade: '12',     score: 32.0,  band: 'Elite' },
    { grade: '12+',    score: 33.0,  band: 'Elite' }
  ];

  // 2. SEILKLETTERN: FRANZÖSISCH (1 bis 9c, ab 5a mit a, a+, b, b+, c, c+)
  const FRENCH_GRADES = [
    { grade: '1',    score: 1.0,  band: 'Anfänger' },
    { grade: '2',    score: 2.0,  band: 'Anfänger' },
    { grade: '3',    score: 3.0,  band: 'Anfänger' },
    { grade: '4a',   score: 4.0,  band: 'Anfänger' },
    { grade: '4b',   score: 5.0,  band: 'Anfänger' },
    { grade: '4c',   score: 6.0,  band: 'Anfänger' },
    { grade: '5a',   score: 7.0,  band: 'Anfänger' },
    { grade: '5a+',  score: 7.5,  band: 'Anfänger' },
    { grade: '5b',   score: 8.0,  band: 'Anfänger' },
    { grade: '5b+',  score: 8.5,  band: 'Fortgeschritten' },
    { grade: '5c',   score: 9.0,  band: 'Fortgeschritten' },
    { grade: '5c+',  score: 9.5,  band: 'Fortgeschritten' },
    { grade: '6a',   score: 10.0, band: 'Fortgeschritten' },
    { grade: '6a+',  score: 11.0, band: 'Fortgeschritten' },
    { grade: '6b',   score: 12.0, band: 'Fortgeschritten' },
    { grade: '6b+',  score: 13.0, band: 'Fortgeschritten' },
    { grade: '6c',   score: 14.0, band: 'Erfahren' },
    { grade: '6c+',  score: 15.0, band: 'Erfahren' },
    { grade: '7a',   score: 16.0, band: 'Erfahren' },
    { grade: '7a+',  score: 17.0, band: 'Erfahren' },
    { grade: '7b',   score: 18.0, band: 'Erfahren' },
    { grade: '7b+',  score: 19.0, band: 'Erfahren' },
    { grade: '7c',   score: 20.0, band: 'Erfahren' },
    { grade: '7c+',  score: 21.0, band: 'Erfahren' },
    { grade: '8a',   score: 22.0, band: 'Experte' },
    { grade: '8a+',  score: 23.0, band: 'Experte' },
    { grade: '8b',   score: 24.0, band: 'Experte' },
    { grade: '8b+',  score: 25.0, band: 'Experte' },
    { grade: '8c',   score: 26.0, band: 'Experte' },
    { grade: '8c+',  score: 27.0, band: 'Elite' },
    { grade: '9a',   score: 28.0, band: 'Elite' },
    { grade: '9a+',  score: 29.0, band: 'Elite' },
    { grade: '9b',   score: 30.0, band: 'Elite' },
    { grade: '9b+',  score: 31.0, band: 'Elite' },
    { grade: '9c',   score: 32.0, band: 'Elite' }
  ];

  // 3. SEILKLETTERN: YDS (USA, 5.4 bis 5.15d, ab 5.10 mit a, b, c, d)
  const YDS_GRADES = [
    { grade: '5.4',   score: 3.0,  band: 'Anfänger' },
    { grade: '5.5',   score: 4.0,  band: 'Anfänger' },
    { grade: '5.6',   score: 5.0,  band: 'Anfänger' },
    { grade: '5.7',   score: 6.0,  band: 'Anfänger' },
    { grade: '5.8',   score: 7.0,  band: 'Anfänger' },
    { grade: '5.9',   score: 8.0,  band: 'Anfänger' },
    { grade: '5.10a', score: 9.2,  band: 'Fortgeschritten' },
    { grade: '5.10b', score: 10.0, band: 'Fortgeschritten' },
    { grade: '5.10c', score: 11.0, band: 'Fortgeschritten' },
    { grade: '5.10d', score: 12.0, band: 'Fortgeschritten' },
    { grade: '5.11a', score: 13.0, band: 'Fortgeschritten' },
    { grade: '5.11b', score: 14.0, band: 'Erfahren' },
    { grade: '5.11c', score: 15.0, band: 'Erfahren' },
    { grade: '5.11d', score: 16.0, band: 'Erfahren' },
    { grade: '5.12a', score: 17.0, band: 'Erfahren' },
    { grade: '5.12b', score: 18.0, band: 'Erfahren' },
    { grade: '5.12c', score: 19.0, band: 'Erfahren' },
    { grade: '5.12d', score: 20.0, band: 'Erfahren' },
    { grade: '5.13a', score: 21.0, band: 'Erfahren' },
    { grade: '5.13b', score: 22.0, band: 'Experte' },
    { grade: '5.13c', score: 23.0, band: 'Experte' },
    { grade: '5.13d', score: 24.0, band: 'Experte' },
    { grade: '5.14a', score: 25.0, band: 'Experte' },
    { grade: '5.14b', score: 26.0, band: 'Experte' },
    { grade: '5.14c', score: 27.0, band: 'Elite' },
    { grade: '5.14d', score: 28.0, band: 'Elite' },
    { grade: '5.15a', score: 29.0, band: 'Elite' },
    { grade: '5.15b', score: 30.0, band: 'Elite' },
    { grade: '5.15c', score: 31.0, band: 'Elite' },
    { grade: '5.15d', score: 32.0, band: 'Elite' }
  ];

  // 4. SEILKLETTERN: SÄCHSISCH (I bis XIIc, ab VII mit a, b, c)
  const SAXON_GRADES = [
    { grade: 'I',    score: 1.0,  band: 'Anfänger' },
    { grade: 'II',   score: 2.0,  band: 'Anfänger' },
    { grade: 'III',  score: 3.0,  band: 'Anfänger' },
    { grade: 'IV',   score: 4.5,  band: 'Anfänger' },
    { grade: 'V',    score: 5.8,  band: 'Anfänger' },
    { grade: 'VI',   score: 7.0,  band: 'Anfänger' },
    { grade: 'VIIa', score: 8.0,  band: 'Anfänger' },
    { grade: 'VIIb', score: 8.8,  band: 'Fortgeschritten' },
    { grade: 'VIIc', score: 9.8,  band: 'Fortgeschritten' },
    { grade: 'VIIIa',score: 11.0, band: 'Fortgeschritten' },
    { grade: 'VIIIb',score: 12.0, band: 'Fortgeschritten' },
    { grade: 'VIIIc',score: 13.0, band: 'Fortgeschritten' },
    { grade: 'IXa',  score: 14.2, band: 'Erfahren' },
    { grade: 'IXb',  score: 15.2, band: 'Erfahren' },
    { grade: 'IXc',  score: 16.2, band: 'Erfahren' },
    { grade: 'Xa',   score: 17.2, band: 'Erfahren' },
    { grade: 'Xb',   score: 18.5, band: 'Erfahren' },
    { grade: 'Xc',   score: 20.0, band: 'Erfahren' },
    { grade: 'XIa',  score: 21.5, band: 'Experte' },
    { grade: 'XIb',  score: 23.0, band: 'Experte' },
    { grade: 'XIc',  score: 24.5, band: 'Experte' },
    { grade: 'XIIa', score: 26.0, band: 'Experte' },
    { grade: 'XIIb', score: 27.5, band: 'Elite' },
    { grade: 'XIIc', score: 29.0, band: 'Elite' }
  ];

  // 5. SEILKLETTERN: EWBANK (10 bis 39, rein numerisch)
  const EWBANK_GRADES = [
    { grade: '10', score: 3.0,  band: 'Anfänger' },
    { grade: '11', score: 4.0,  band: 'Anfänger' },
    { grade: '12', score: 5.0,  band: 'Anfänger' },
    { grade: '13', score: 6.0,  band: 'Anfänger' },
    { grade: '14', score: 7.0,  band: 'Anfänger' },
    { grade: '15', score: 7.6,  band: 'Anfänger' },
    { grade: '16', score: 8.2,  band: 'Anfänger' },
    { grade: '17', score: 8.8,  band: 'Fortgeschritten' },
    { grade: '18', score: 9.4,  band: 'Fortgeschritten' },
    { grade: '19', score: 10.2, band: 'Fortgeschritten' },
    { grade: '20', score: 11.0, band: 'Fortgeschritten' },
    { grade: '21', score: 12.0, band: 'Fortgeschritten' },
    { grade: '22', score: 13.0, band: 'Fortgeschritten' },
    { grade: '23', score: 14.0, band: 'Erfahren' },
    { grade: '24', score: 15.0, band: 'Erfahren' },
    { grade: '25', score: 16.0, band: 'Erfahren' },
    { grade: '26', score: 17.0, band: 'Erfahren' },
    { grade: '27', score: 18.0, band: 'Erfahren' },
    { grade: '28', score: 19.0, band: 'Erfahren' },
    { grade: '29', score: 20.0, band: 'Erfahren' },
    { grade: '30', score: 21.0, band: 'Erfahren' },
    { grade: '31', score: 22.0, band: 'Experte' },
    { grade: '32', score: 23.0, band: 'Experte' },
    { grade: '33', score: 24.0, band: 'Experte' },
    { grade: '34', score: 25.0, band: 'Experte' },
    { grade: '35', score: 26.0, band: 'Experte' },
    { grade: '36', score: 27.0, band: 'Elite' },
    { grade: '37', score: 28.0, band: 'Elite' },
    { grade: '38', score: 29.2, band: 'Elite' },
    { grade: '39', score: 30.5, band: 'Elite' }
  ];

  // 6. BOULDERN: FONTAINEBLEAU (Fb, 3 bis 9A, ab 6A mit A, A+, B, B+, C, C+)
  const FB_GRADES = [
    { grade: '3',   score: 3.0,  band: 'Anfänger' },
    { grade: '4',   score: 5.0,  band: 'Anfänger' },
    { grade: '4+',  score: 7.0,  band: 'Anfänger' },
    { grade: '5',   score: 9.0,  band: 'Fortgeschritten' },
    { grade: '5+',  score: 11.0, band: 'Fortgeschritten' },
    { grade: '6A',  score: 12.8, band: 'Fortgeschritten' },
    { grade: '6A+', score: 13.8, band: 'Erfahren' },
    { grade: '6B',  score: 14.8, band: 'Erfahren' },
    { grade: '6B+', score: 15.8, band: 'Erfahren' },
    { grade: '6C',  score: 16.8, band: 'Erfahren' },
    { grade: '6C+', score: 17.8, band: 'Erfahren' },
    { grade: '7A',  score: 18.8, band: 'Erfahren' },
    { grade: '7A+', score: 19.8, band: 'Erfahren' },
    { grade: '7B',  score: 20.8, band: 'Erfahren' },
    { grade: '7B+', score: 21.8, band: 'Experte' },
    { grade: '7C',  score: 22.8, band: 'Experte' },
    { grade: '7C+', score: 23.8, band: 'Experte' },
    { grade: '8A',  score: 24.8, band: 'Experte' },
    { grade: '8A+', score: 25.8, band: 'Experte' },
    { grade: '8B',  score: 26.8, band: 'Elite' },
    { grade: '8B+', score: 27.8, band: 'Elite' },
    { grade: '8C',  score: 28.8, band: 'Elite' },
    { grade: '8C+', score: 29.8, band: 'Elite' },
    { grade: '9A',  score: 31.8, band: 'Elite' }
  ];

  // 7. BOULDERN: V-SCALE (HUECO, VB bis V17)
  const V_SCALE_GRADES = [
    { grade: 'VB',  score: 2.5,  band: 'Anfänger' },
    { grade: 'V0-', score: 4.0,  band: 'Anfänger' },
    { grade: 'V0',  score: 6.0,  band: 'Anfänger' },
    { grade: 'V0+', score: 8.0,  band: 'Anfänger' },
    { grade: 'V1',  score: 10.5, band: 'Fortgeschritten' },
    { grade: 'V2',  score: 12.5, band: 'Fortgeschritten' },
    { grade: 'V3',  score: 14.5, band: 'Erfahren' },
    { grade: 'V4',  score: 16.5, band: 'Erfahren' },
    { grade: 'V5',  score: 17.6, band: 'Erfahren' },
    { grade: 'V6',  score: 18.7, band: 'Erfahren' },
    { grade: 'V7',  score: 19.8, band: 'Erfahren' },
    { grade: 'V8',  score: 20.9, band: 'Erfahren' },
    { grade: 'V9',  score: 22.0, band: 'Experte' },
    { grade: 'V10', score: 23.0, band: 'Experte' },
    { grade: 'V11', score: 24.7, band: 'Experte' },
    { grade: 'V12', score: 25.8, band: 'Experte' },
    { grade: 'V13', score: 26.8, band: 'Elite' },
    { grade: 'V14', score: 27.8, band: 'Elite' },
    { grade: 'V15', score: 28.8, band: 'Elite' },
    { grade: 'V16', score: 29.9, band: 'Elite' },
    { grade: 'V17', score: 32.0, band: 'Elite' }
  ];

  const TABLES = {
    UIAA: UIAA_GRADES,
    FRENCH: FRENCH_GRADES,
    YDS: YDS_GRADES,
    FB: FB_GRADES,
    V_SCALE: V_SCALE_GRADES
  };

  /**
   * Liefert die Liste aller Grad-Einträge für ein System.
   */
  function getSystemGrades(systemId) {
    const key = normalizeSystemKey(systemId);
    return TABLES[key] || UIAA_GRADES;
  }

  /**
   * Normalisiert System-Schlüssel (z. B. 'uiaa', 'v-scale', 'franz' -> kanonische Keys).
   */
  function normalizeSystemKey(key, isBoulder = false) {
    if (!key) return isBoulder ? SYSTEMS.FB : SYSTEMS.UIAA;
    const clean = String(key).trim().toUpperCase().replace(/[-\s]/g, '_');
    if (clean === 'FRANZ' || clean === 'FRENCH' || clean === 'FR' || clean === 'FRANZÖSISCH') {
      return isBoulder ? SYSTEMS.FB : SYSTEMS.FRENCH;
    }
    if (clean === 'FB' || clean === 'FONTAINEBLEAU') return SYSTEMS.FB;
    if (clean === 'V_SCALE' || clean === 'V' || clean === 'HUECO' || clean === 'VSCALE' || clean.includes('V_SKAL') || clean.includes('VSKAL') || clean.includes('V_SCAL') || clean.includes('VSCAL')) {
      return SYSTEMS.V_SCALE;
    }
    if (clean === 'YDS' || clean === 'USA') return SYSTEMS.YDS;
    if (clean === 'SAXON' || clean === 'SÄCHSISCH' || clean === 'SACHSISCH' || clean === 'ELBE') return SYSTEMS.UIAA;
    if (clean === 'EWBANK' || clean === 'AUS') return SYSTEMS.UIAA;
    if (clean === 'UIAA') return SYSTEMS.UIAA;
    return isBoulder ? SYSTEMS.FB : SYSTEMS.UIAA;
  }

  /**
   * Wandelt einen kanonischen Score in den am besten passenden Grad eines Zielsystems um.
   */
  function scoreToGrade(score, targetSystem, isBoulder = false) {
    const key = normalizeSystemKey(targetSystem, isBoulder);
    const table = TABLES[key] || (isBoulder ? FB_GRADES : UIAA_GRADES);
    if (typeof score !== 'number' || isNaN(score)) score = 1.0;

    let closest = table[0];
    let minDiff = Math.abs(closest.score - score);

    for (let i = 1; i < table.length; i++) {
      const item = table[i];
      const diff = Math.abs(item.score - score);
      if (diff < minDiff) {
        minDiff = diff;
        closest = item;
      }
    }
    return closest;
  }

  /**
   * Liefert den kanonischen Score für einen Grad-String in einem System.
   */
  function gradeToScore(gradeStr, system, isBoulder = false) {
    if (!gradeStr || gradeStr === '-') return 0;
    const clean = String(gradeStr).trim().toUpperCase();

    const key = normalizeSystemKey(system, isBoulder);
    const table = TABLES[key] || (isBoulder ? FB_GRADES : UIAA_GRADES);

    const exact = table.find(g => g.grade.toUpperCase() === clean);
    if (exact) return exact.score;

    // Toleranter Fallback: Leerzeichen und Vorzeichen entfernen
    const normClean = clean.replace(/\s+/g, '');
    const found = table.find(g => g.grade.toUpperCase().replace(/\s+/g, '') === normClean);
    if (found) return found.score;

    // Intermediate / Slash-Grade Handling (z. B. '7+/8-', '7/7+', '6A/6A+', 'V3/4', 'V3/V4', '8A/8A+', '5.10A/B')
    if (clean.includes('/')) {
      const parts = clean.split('/').map(p => p.trim());
      if (parts.length === 2 && parts[0] && parts[1]) {
        let p1 = parts[0];
        let p2 = parts[1];

        // Falls p2 nur Buchstabe oder Suffix ist (z. B. '6A/B' -> '6B' oder '5.10A/B' -> '5.10B')
        if (/^[A-D]\+?$/i.test(p2)) {
          const prefixMatch = p1.match(/^(\d+|5\.\d+)/);
          if (prefixMatch) p2 = prefixMatch[1] + p2;
        } else if (p2 === '+' || p2 === '-') {
          p2 = p1.replace(/[+-]$/, '') + p2;
        } else if (/^\d+$/.test(p2) && /^V\d+$/i.test(p1)) {
          p2 = 'V' + p2;
        }

        const s1 = gradeToScore(p1, system, isBoulder);
        const s2 = gradeToScore(p2, system, isBoulder);
        if (s1 > 0 && s2 > 0) {
          return Number(((s1 + s2) / 2).toFixed(2));
        } else if (s1 > 0) {
          return s1;
        } else if (s2 > 0) {
          return s2;
        }
      }
    }

    // Fallback: Auch gegen andere Skalen prüfen, falls system unpassend war
    if (!system || system === 'AUTO') {
      const candidateSystems = isBoulder ? [SYSTEMS.FB, SYSTEMS.V_SCALE] : [SYSTEMS.UIAA, SYSTEMS.FRENCH, SYSTEMS.YDS];
      for (const sys of candidateSystems) {
        if (sys === key) continue;
        const s = gradeToScore(clean, sys, isBoulder);
        if (s > 0) return s;
      }
    }

    return 0;
  }

  function isBoulderType(type) {
    if (!type) return false;
    const clean = String(type).toLowerCase().trim();
    return clean === 'bouldern' || clean === 'hallenbouldern' || clean === 'felsbouldern' || clean.includes('boulder');
  }

  /**
   * Erkennt die Skala automatisch anhand des Formats und der Kletterart.
   */
  function detectSystem(gradeStr, kletterart = 'Hallenklettern') {
    const isBoulder = isBoulderType(kletterart);
    if (!gradeStr || gradeStr === '-') return isBoulder ? SYSTEMS.FB : SYSTEMS.UIAA;
    const clean = String(gradeStr).trim();

    if (clean.includes('/')) {
      const firstPart = clean.split('/')[0].trim();
      if (firstPart) return detectSystem(firstPart, kletterart);
    }

    if (isBoulder) {
      if (/^V\d+/i.test(clean) || clean.toUpperCase() === 'VB' || /^V0[+-]?/i.test(clean)) {
        return SYSTEMS.V_SCALE;
      }
      return SYSTEMS.FB;
    }

    // Seilklettern
    if (/^5\.\d+/i.test(clean)) return SYSTEMS.YDS;
    // Französisch hat typisch Kleinbuchstaben mit a, b, c und optionalem + ab 4a/5a, z. B. 6a, 6b+, 7c+
    if (/^[1-9][abc]\+?$/i.test(clean)) return SYSTEMS.FRENCH;
    // UIAA typisch mit Vorzeichen hinten: 6-, 6+, 7+, 10-
    if (/^(1[0-2]|[1-9])([+-]|\+\/|-|\/\d+)?$/.test(clean)) return SYSTEMS.UIAA;

    return SYSTEMS.UIAA;
  }

  /**
   * Findet Skill-Band zu einem kanonischen Score.
   */
  function getGradeBand(score) {
    if (typeof score !== 'number' || isNaN(score) || score < 8.7) return 'Anfänger';
    if (score < 13.8) return 'Fortgeschritten';
    if (score < 21.5) return 'Erfahren';
    if (score < 26.5) return 'Experte';
    return 'Elite';
  }

  /**
   * Ermittelt einen Smart-Default für das System anhand des Orts/Gebiets.
   */
  function suggestSystemFromLocation(locationStr, kletterart = 'Hallenklettern') {
    const isBoulder = isBoulderType(kletterart);
    if (!locationStr || typeof locationStr !== 'string') {
      return isBoulder ? SYSTEMS.FB : SYSTEMS.UIAA;
    }
    const loc = locationStr.toLowerCase();

    if (loc.includes('usa') || loc.includes('yosemite') || loc.includes('joshua') || loc.includes('red river') || loc.includes('bishop') || loc.includes('squamish')) {
      return isBoulder ? SYSTEMS.V_SCALE : SYSTEMS.YDS;
    }
    if (loc.includes('arco') || loc.includes('italien') || loc.includes('italy') || loc.includes('frankreich') || loc.includes('france') || loc.includes('spanien') || loc.includes('spain') || loc.includes('mallorca') || loc.includes('siurana') || loc.includes('finale') || loc.includes('céüse') || loc.includes('ceuse') || loc.includes('fontainebleau')) {
      return isBoulder ? SYSTEMS.FB : SYSTEMS.FRENCH;
    }

    return isBoulder ? SYSTEMS.FB : SYSTEMS.UIAA;
  }

  /**
   * MIGRATION & NORMALISIERUNG ALTER EINTRÄGE (KEIN DATENVERLUST!)
   * -------------------------------------------------------------
   * Stellt sicher, dass jeder Klettereintrag original_system, original_grade
   * und canonical_score besitzt, ohne Metadaten zu modifizieren.
   */
  function normalizeLegacyEntry(entry) {
    if (!entry) return entry;
    const isBoulder = isBoulderType(entry.subType || entry.kletterart);

    // Wenn bereits vollständig migriert: prüfen ob canonical_score durch früheren Fallback-Bug auf 8.0/10.0 gerutscht ist oder ob slash grade
    if (entry.original_system && entry.original_grade && typeof entry.canonical_score === 'number' && !isNaN(entry.canonical_score)) {
      if (entry.canonical_score === 8.0 || entry.canonical_score === 10.0 || String(entry.original_grade).includes('/')) {
        const correctScore = gradeToScore(entry.original_grade, entry.original_system, isBoulder);
        if (correctScore > 0 && Math.abs(correctScore - entry.canonical_score) > 0.05) {
          const updated = { ...entry };
          updated.canonical_score = correctScore;
          updated.band = getGradeBand(correctScore);
          const uiaaGradeObj = scoreToGrade(correctScore, isBoulder ? SYSTEMS.V_SCALE : SYSTEMS.UIAA, isBoulder);
          const franzGradeObj = scoreToGrade(correctScore, isBoulder ? SYSTEMS.FB : SYSTEMS.FRENCH, isBoulder);
          updated.uiaa = uiaaGradeObj ? uiaaGradeObj.grade : updated.uiaa;
          updated.franz = franzGradeObj ? franzGradeObj.grade : updated.franz;
          return updated;
        }
      }
      return entry;
    }

    const copy = { ...entry };
    let detectedSys = entry.original_system || null;
    let originalGrade = entry.original_grade || null;

    if (!originalGrade) {
      if (isBoulder) {
        if (copy.uiaa && copy.uiaa !== '-' && /^V/i.test(copy.uiaa)) {
          originalGrade = copy.uiaa;
          detectedSys = SYSTEMS.V_SCALE;
        } else if (copy.franz && copy.franz !== '-') {
          originalGrade = copy.franz;
          detectedSys = SYSTEMS.FB;
        } else if (copy.uiaa && copy.uiaa !== '-') {
          originalGrade = copy.uiaa;
          detectedSys = SYSTEMS.V_SCALE;
        }
      } else {
        if (copy.uiaa && copy.uiaa !== '-') {
          originalGrade = copy.uiaa;
          detectedSys = detectSystem(copy.uiaa, copy.kletterart) || SYSTEMS.UIAA;
        } else if (copy.franz && copy.franz !== '-') {
          originalGrade = copy.franz;
          detectedSys = detectSystem(copy.franz, copy.kletterart) || SYSTEMS.FRENCH;
        }
      }
    }

    if (!originalGrade) {
      originalGrade = isBoulder ? 'FB' : '5';
      detectedSys = isBoulder ? SYSTEMS.FB : SYSTEMS.UIAA;
    }

    if (!detectedSys) {
      detectedSys = detectSystem(originalGrade, copy.kletterart);
    }

    detectedSys = normalizeSystemKey(detectedSys, isBoulder);
    let canonicalScore = gradeToScore(originalGrade, detectedSys, isBoulder);

    // Fallback: Wenn in der erkannten Skala nicht gefunden, gegen alle Skalen der Kategorie prüfen
    if (canonicalScore === 0) {
      const candidateSystems = isBoulder ? [SYSTEMS.FB, SYSTEMS.V_SCALE] : [SYSTEMS.UIAA, SYSTEMS.FRENCH, SYSTEMS.YDS];
      for (const sys of candidateSystems) {
        const s = gradeToScore(originalGrade, sys, isBoulder);
        if (s > 0) {
          detectedSys = sys;
          canonicalScore = s;
          break;
        }
      }
      if (canonicalScore === 0) {
        // Generischer Fallback
        canonicalScore = isBoulder ? 10.0 : 8.0;
      }
    }

    copy.original_system = detectedSys;
    copy.original_grade = originalGrade;
    copy.canonical_score = Number(canonicalScore.toFixed(2));

    // Abwärtskompatibilität: uiaa, franz und band immer konsistent auffüllen
    const uiaaGradeObj = scoreToGrade(copy.canonical_score, isBoulder ? SYSTEMS.V_SCALE : SYSTEMS.UIAA, isBoulder);
    const franzGradeObj = scoreToGrade(copy.canonical_score, isBoulder ? SYSTEMS.FB : SYSTEMS.FRENCH, isBoulder);

    copy.uiaa = uiaaGradeObj ? uiaaGradeObj.grade : (copy.uiaa || '-');
    copy.franz = franzGradeObj ? franzGradeObj.grade : (copy.franz || '-');
    copy.band = getGradeBand(copy.canonical_score);

    return copy;
  }

  /**
   * Liefert das kurze Label für ein System (z. B. 'UIAA', 'FR', 'Fb', 'V', 'YDS').
   */
  function getSystemLabelShort(systemId) {
    const key = normalizeSystemKey(systemId);
    return (SYSTEM_METADATA[key] && SYSTEM_METADATA[key].short) || key;
  }

  const TECH_AID_GRADES = ['A0', 'A1', 'A2', 'A2+', 'A3', 'A3+', 'A4', 'A4+', 'A5', 'C0', 'C1', 'C2', 'C2+', 'C3', 'C3+', 'C4', 'C4+', 'C5'];

  function getEntryAid(entry) {
    if (!entry) return '';
    if (entry.aid && String(entry.aid).trim() !== '' && String(entry.aid).trim() !== '-') {
      return String(entry.aid).trim();
    }
    if (entry.absicherung && String(entry.absicherung).trim() !== '' && String(entry.absicherung).trim() !== '-') {
      return String(entry.absicherung).trim();
    }
    if (Array.isArray(entry.pitchesDetail) && entry.pitchesDetail.length > 0) {
      const aidList = entry.pitchesDetail
        .map(p => (p.aid || p.absicherung || '').trim())
        .filter(a => a && a !== '-');
      if (aidList.length === 0) return '';
      let maxIdx = -1;
      let maxAid = aidList[0];
      aidList.forEach(a => {
        const idx = TECH_AID_GRADES.indexOf(a);
        if (idx > maxIdx) {
          maxIdx = idx;
          maxAid = a;
        }
      });
      return maxAid;
    }
    return '';
  }

  /**
   * ZENTRALE ANZEIGE-FORMATIERUNG (formatGrade)
   * -------------------------------------------------------------
   * Formatiert einen Klettereintrag basierend auf den Präferenzen des Nutzers:
   * - Wenn original_system mit der bevorzugten Skala übereinstimmt: z. B. "7+"
   * - Wenn abweichend: konvertiert in bevorzugte Skala und zeigt Original an:
   *   z. B. "6-" oder im Detail "UIAA 6-" bzw. "UIAA 5- A0".
   */
  function formatGrade(entry, userPreferences = {}, isDetail = false) {
    if (!entry) return '-';
    const norm = normalizeLegacyEntry(entry);
    const isBoulder = isBoulderType(norm.subType || norm.kletterart);

    const prefSystemRaw = isBoulder
      ? (userPreferences.boulderScale || userPreferences.currentBoulderGradeSystem || 'FB')
      : (userPreferences.climbScale || userPreferences.currentClimbingGradeSystem || 'UIAA');

    const prefSys = normalizeSystemKey(prefSystemRaw, isBoulder);
    const origSys = normalizeSystemKey(norm.original_system || (isBoulder ? 'FB' : 'UIAA'), isBoulder);

    const isVScale = (sys, gradeStr) => {
      return sys === SYSTEMS.V_SCALE || /^V[B0-9]/i.test(String(gradeStr || '').trim());
    };

    const aid = getEntryAid(entry || norm);
    const aidSuffix = aid ? ` ${aid}` : '';

    // Gleiches System -> Direkt den Originalgrad anzeigen
    if (origSys === prefSys) {
      if (isDetail) {
        if (isVScale(origSys, norm.original_grade)) {
          return `${norm.original_grade}${aidSuffix}`;
        }
        return `${getSystemLabelShort(origSys)} ${norm.original_grade}${aidSuffix}`;
      }
      return `${norm.original_grade}${aidSuffix}`;
    }

    // Abweichendes System -> Über canonical_score umrechnen
    const convertedGradeObj = scoreToGrade(norm.canonical_score, prefSys, isBoulder);
    const convertedStr = convertedGradeObj ? convertedGradeObj.grade : norm.original_grade;

    if (isDetail) {
      if (isVScale(prefSys, convertedStr)) {
        return `${convertedStr}${aidSuffix}`;
      }
      return `${getSystemLabelShort(prefSys)} ${convertedStr}${aidSuffix}`;
    }

    // In der Tour-/Kletterei-Vorschau (Kartenliste) nur die gewählte Zielschwierigkeit anzeigen
    return `${convertedStr}${aidSuffix}`;
  }

  // Export
  const GradesModule = {
    SYSTEMS,
    SYSTEM_METADATA,
    TECH_AID_GRADES,
    UIAA_GRADES,
    FRENCH_GRADES,
    YDS_GRADES,
    FB_GRADES,
    V_SCALE_GRADES,
    TABLES,
    getSystemGrades,
    normalizeSystemKey,
    scoreToGrade,
    gradeToScore,
    detectSystem,
    getGradeBand,
    suggestSystemFromLocation,
    normalizeLegacyEntry,
    getSystemLabelShort,
    getEntryAid,
    formatGrade,
    isBoulderType
  };

  global.Grades = GradesModule;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GradesModule;
  }
})(typeof window !== 'undefined' ? window : globalThis);
