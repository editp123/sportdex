import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { DOMParser } from '@xmldom/xmldom';

// Patch DOMParser to support querySelector used by parseGpxContent
const origParse = DOMParser.prototype.parseFromString;
DOMParser.prototype.parseFromString = function(s, type) {
  const doc = origParse.call(this, s, type);
  doc.querySelector = function(sel) {
    const el = doc.getElementsByTagName(sel);
    return el && el.length > 0 ? el[0] : null;
  };
  return doc;
};

describe('Zepp Tour Import Reference Tests (Immutable 0 hm Difference)', { timeout: 60000 }, () => {
  let ctx;

  beforeAll(() => {
    const appCode = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
    ctx = {
      DOMParser,
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      L: {
        divIcon: () => ({}),
        Layer: { extend: () => function(){} },
        TileLayer: function(){}
      },
      window: {
        devicePixelRatio: 1,
        addEventListener: () => {},
        location: { search: '' }
      },
      document: {
        addEventListener: () => {},
        getElementById: () => null,
        querySelectorAll: () => [],
        createElement: () => ({ style: {} }),
        body: { appendChild: () => {}, removeChild: () => {} }
      },
      console: console,
      setTimeout: setTimeout,
      clearTimeout: clearTimeout,
      Math: Math,
      Number: Number,
      Array: Array,
      Object: Object,
      parseFloat: parseFloat,
      parseInt: parseInt,
      isNaN: isNaN,
      Infinity: Infinity,
      Blob: class {},
      URL: { createObjectURL: () => '', revokeObjectURL: () => {} }
    };
    ctx.window.document = ctx.document;
    ctx.window.localStorage = ctx.localStorage;
    ctx.window.DOMParser = ctx.DOMParser;
    ctx.window.L = ctx.L;
    vm.createContext(ctx);
    vm.runInContext(appCode, ctx);
  });

  const testCases = [
    {
      id: "dreimark",
      name: "Dreimarkstein",
      file: "Zepp20260904083306.gpx",
      targetAscent: 1715,
      targetDescent: 1739
    },
    {
      id: "freiwandern",
      name: "Freiwandern",
      file: "Zepp20260826065124.gpx",
      targetAscent: 1801,
      targetDescent: 2564
    },
    {
      id: "scaffa",
      name: "La Scaffa vor dem Sturm",
      file: "Zepp20260815073525 (1).gpx",
      targetAscent: 1134,
      targetDescent: 1147
    },
    {
      id: "korsika",
      name: "Die Königin Korsikas",
      file: "Zepp20260805060105.gpx",
      targetAscent: 1328,
      targetDescent: 1337
    }
  ];

  for (const tc of testCases) {
    it(`should parse ${tc.name} with exactly ${tc.targetAscent} hm ascent (0 hm diff)`, async () => {
      const gpxPath = path.resolve('C:/Users/mathe/Downloads', tc.file);
      if (!fs.existsSync(gpxPath)) {
        console.warn(`File not found: ${gpxPath}, skipping`);
        return;
      }
      const gpxContent = fs.readFileSync(gpxPath, 'utf-8');
      const parseGpxContent = ctx.parseGpxContent;
      expect(typeof parseGpxContent).toBe('function');

      const result = await parseGpxContent(gpxContent, tc.file);
      expect(result.aufstieg).toBe(tc.targetAscent);
      expect(result.abstieg).toBe(tc.targetDescent);
      if (result.track) {
        expect(result.track.length).toBeLessThanOrEqual(10000);
      }
    });
  }
});
