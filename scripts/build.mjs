import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const chunksDir = path.join(distDir, 'chunks');

fs.mkdirSync(chunksDir, { recursive: true });

function extractRange(lines, startMarker, endMarker) {
  const startIdx = lines.findIndex((l) => l.includes(startMarker));
  if (startIdx === -1) throw new Error(`Start marker not found: ${startMarker}`);
  const endIdx = endMarker
    ? lines.findIndex((l, i) => i > startIdx && l.includes(endMarker))
    : lines.length;
  if (endIdx === -1) throw new Error(`End marker not found: ${endMarker}`);
  return { startIdx, endIdx, block: lines.slice(startIdx, endIdx).join('\n') };
}

function buildChunkLoaderRuntime(chunkVersion) {
  return `
;(function(){
  var pending = {};
  var loaded = {};
  window.__sportdexChunkVersion = ${JSON.stringify(chunkVersion)};
  window.__sportdexLoadChunk = function(chunkPath) {
    if (loaded[chunkPath]) return Promise.resolve();
    if (pending[chunkPath]) return pending[chunkPath];
    pending[chunkPath] = new Promise(function(resolve, reject) {
      var s = document.createElement('script');
      s.src = chunkPath + '?v=' + encodeURIComponent(window.__sportdexChunkVersion);
      s.async = false;
      s.onload = function() { loaded[chunkPath] = true; resolve(); };
      s.onerror = function() {
        delete pending[chunkPath];
        reject(new Error('Chunk load failed: ' + chunkPath));
      };
      document.head.appendChild(s);
    });
    return pending[chunkPath];
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(function() {
      ['dist/chunks/year-review.min.js', 'dist/chunks/track-trimmer.min.js', 'dist/chunks/gpx-editor.min.js'].forEach(function(p) {
        if (!loaded[p] && !pending[p]) {
          var l = document.createElement('link');
          l.rel = 'prefetch';
          l.as = 'script';
          l.href = p + '?v=' + encodeURIComponent(window.__sportdexChunkVersion);
          document.head.appendChild(l);
        }
      });
    }, { timeout: 2500 });
  }
})();
`;
}

function makeStub(chunkPath, fnNames, preDecl = '') {
  const stubs = fnNames.map((fn) => `
;(function(fnName, path) {
  var stub = function() {
    var self = this, args = Array.prototype.slice.call(arguments);
    return window.__sportdexLoadChunk(path).then(function() {
      var target = window[fnName];
      if (typeof target === 'function' && target !== stub) {
        return target.apply(self, args);
      }
    });
  };
  window[fnName] = stub;
})(${JSON.stringify(fn)}, ${JSON.stringify(chunkPath)});`).join('\n');
  return `${preDecl}\n${stubs}\n`;
}

async function runBuild() {
  const htmlSrc = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const vMatch = htmlSrc.match(/(?:app(?:\.core\.min)?\.js)\?v=([0-9.]+)/);
  const assetVersion = vMatch ? vMatch[1] : '13.133';

  // 1. JS Code-Splitting + Minification
  const appLines = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8').split(/\r?\n/);

  const yrRange = extractRange(appLines, '// 23. JAHRESRÜCKBLICK ENGINE', '// 24. DETAIL-MODAL');
  const trimRange = extractRange(appLines, '// 24B. TRACK-TRIMMER IM BEARBEITEN-MODAL', '// 25. FORMULARE BEARBEITEN');
  const gpxRange = extractRange(appLines, '// 28. GPX FIX & TRACK-EDITOR', null);

  // Sync mobile review year wrapper at bottom of gpxRange stays usable on year-review too
  const syncMobileReviewFn = `
window.syncMobileReviewYear = function(year) {
  var select = document.getElementById('review-year-select');
  if (select) {
    select.value = year;
    renderYearReview();
  }
};`;

  // Normalize cross-boundary shared variables inside split chunks so global scope re-declaration never throws
  const trimCode = trimRange.block.replace(/\blet currentEditTourTrim\s*=/, 'var currentEditTourTrim =');
  const gpxCode = gpxRange.block.replace(/\blet gpxFixInlineMapInstance\s*=/, 'var gpxFixInlineMapInstance =');

  // Build core source by splicing split chunks with clean lazy-loader stubs (reverse index order!)
  const coreLines = appLines.slice();
  coreLines.splice(
    gpxRange.startIdx,
    gpxRange.endIdx - gpxRange.startIdx,
    makeStub(
      'dist/chunks/gpx-editor.min.js',
      [
        'populateGpxFixTourSelect',
        'onGpxFixTourSelected',
        'openGpxFixModalForSelected',
        'openGpxFixModal',
        'closeGpxFixModal',
        'saveGpxFixToTour',
        'exportGpxFixFile',
        'undoGpxFixAction',
        'redoGpxFixAction',
        'resetGpxFixTrack',
        'deleteSelectedGpxRange',
        'deleteInspectedPoint',
        'saveInspectedPointElevation',
        'updateRangeSliders',
        'toggleGpxFixKmMarkers'
      ],
      'var gpxFixInlineMapInstance = null;'
    ) + '\n' + syncMobileReviewFn
  );
  coreLines.splice(
    trimRange.startIdx,
    trimRange.endIdx - trimRange.startIdx,
    makeStub('dist/chunks/track-trimmer.min.js', ['initEditTourTrimmer'], 'var currentEditTourTrim = null;')
  );
  coreLines.splice(
    yrRange.startIdx,
    yrRange.endIdx - yrRange.startIdx,
    makeStub('dist/chunks/year-review.min.js', ['initYearReview', 'renderYearReview'])
  );

  const coreSource = buildChunkLoaderRuntime(assetVersion) + '\n' + coreLines.join('\n');

  const chunkExpose = (fnList) =>
    '\n' + fnList.map((f) => `if (typeof ${f} === 'function') window.${f} = ${f};`).join('\n');

  const yrFull = yrRange.block + chunkExpose(['initYearReview', 'renderYearReview']);
  const trimFull = trimCode + chunkExpose(['initEditTourTrimmer']);
  const gpxFull = gpxCode + chunkExpose([
    'populateGpxFixTourSelect',
    'onGpxFixTourSelected',
    'openGpxFixModalForSelected',
    'openGpxFixModal',
    'closeGpxFixModal',
    'saveGpxFixToTour',
    'exportGpxFixFile',
    'undoGpxFixAction',
    'redoGpxFixAction',
    'resetGpxFixTrack',
    'deleteSelectedGpxRange',
    'deleteInspectedPoint',
    'saveInspectedPointElevation',
    'updateRangeSliders',
    'toggleGpxFixKmMarkers'
  ]);

  const jsOpts = { minify: true, target: ['es2020'], charset: 'utf8' };
  const gradesSrc = fs.readFileSync(path.join(rootDir, 'grades.js'), 'utf8');

  const [coreMin, yrMin, trimMin, gpxMin, gradesMin] = await Promise.all([
    esbuild.transform(coreSource, { ...jsOpts, loader: 'js' }),
    esbuild.transform(yrFull, { ...jsOpts, loader: 'js' }),
    esbuild.transform(trimFull, { ...jsOpts, loader: 'js' }),
    esbuild.transform(gpxFull, { ...jsOpts, loader: 'js' }),
    esbuild.transform(gradesSrc, { ...jsOpts, loader: 'js' })
  ]);

  fs.writeFileSync(path.join(distDir, 'app.core.min.js'), coreMin.code);
  fs.writeFileSync(path.join(chunksDir, 'year-review.min.js'), yrMin.code);
  fs.writeFileSync(path.join(chunksDir, 'track-trimmer.min.js'), trimMin.code);
  fs.writeFileSync(path.join(chunksDir, 'gpx-editor.min.js'), gpxMin.code);
  fs.writeFileSync(path.join(distDir, 'grades.min.js'), gradesMin.code);

  // 2. CSS Code-Splitting + Minification
  const cssLines = fs.readFileSync(path.join(rootDir, 'style.css'), 'utf8').split(/\r?\n/);
  const rawCssSplitIdx = cssLines.findIndex((l) => l.includes('CPR – Climber Performance Rating'));
  if (rawCssSplitIdx === -1) throw new Error('CSS split marker not found');
  const cssSplitIdx = rawCssSplitIdx > 0 && cssLines[rawCssSplitIdx - 1].trim().startsWith('/*')
    ? rawCssSplitIdx - 1
    : rawCssSplitIdx;

  const cssCoreSrc = cssLines.slice(0, cssSplitIdx).join('\n');
  const cssDeferredSrc = cssLines.slice(cssSplitIdx).join('\n');

  const [cssCoreMin, cssDeferredMin] = await Promise.all([
    esbuild.transform(cssCoreSrc, { loader: 'css', minify: true, charset: 'utf8' }),
    esbuild.transform(cssDeferredSrc, { loader: 'css', minify: true, charset: 'utf8' })
  ]);

  fs.writeFileSync(path.join(distDir, 'style.core.min.css'), cssCoreMin.code);
  fs.writeFileSync(path.join(distDir, 'style.deferred.min.css'), cssDeferredMin.code);

  const origJsSize = fs.statSync(path.join(rootDir, 'app.js')).size;
  const origCssSize = fs.statSync(path.join(rootDir, 'style.css')).size;
  const coreJsSize = Buffer.byteLength(coreMin.code);
  const coreCssSize = Buffer.byteLength(cssCoreMin.code);

  console.log(
    `Build complete:\n` +
    `  JS : app.js ${(origJsSize / 1024).toFixed(1)} KB -> app.core.min.js ${(coreJsSize / 1024).toFixed(1)} KB ` +
    `(+ chunks: yr ${(Buffer.byteLength(yrMin.code) / 1024).toFixed(1)} KB, trim ${(Buffer.byteLength(trimMin.code) / 1024).toFixed(1)} KB, gpx ${(Buffer.byteLength(gpxMin.code) / 1024).toFixed(1)} KB)\n` +
    `  CSS: style.css ${(origCssSize / 1024).toFixed(1)} KB -> style.core.min.css ${(coreCssSize / 1024).toFixed(1)} KB ` +
    `(+ style.deferred.min.css ${(Buffer.byteLength(cssDeferredMin.code) / 1024).toFixed(1)} KB)`
  );
}

runBuild().catch((err) => {
  console.error(err);
  process.exit(1);
});
