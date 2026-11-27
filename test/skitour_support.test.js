import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Skitouren & SAC-Skitourenskala Support', () => {
  const indexHtml = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');

  it('includes Skitour in all Tour sport option lists', () => {
    expect(appJs).toMatch(/TOUR_SPORT_OPTIONS\s*=\s*\[[\s\S]*?\{\s*value:\s*'skitour',\s*label:\s*'Skitour'\s*\}/);
    expect(appJs).toMatch(/TOUR_MANUAL_SPORTS\s*=\s*\[[\s\S]*?\{\s*value:\s*'skitour',\s*label:\s*'Skitour'\s*\}/);
    expect(appJs).toMatch(/GPX_TOUR_SPORTS\s*=\s*\[[\s\S]*?\{\s*value:\s*'skitour',\s*label:\s*'Skitour'\s*\}/);
    expect(appJs).toMatch(/TOUR_EDIT_SPORTS\s*=\s*\[[\s\S]*?\{\s*value:\s*'skitour',\s*label:\s*'Skitour'\s*\}/);
  });

  it('defines SAC_SKI_CONFIG with all SAC grades including + and -', () => {
    const requiredGrades = [
      'L-', 'L', 'L+',
      'WS-', 'WS', 'WS+',
      'ZS-', 'ZS', 'ZS+',
      'S-', 'S', 'S+',
      'SS-', 'SS', 'SS+',
      'AS-', 'AS', 'AS+',
      'EX-', 'EX', 'EX+'
    ];

    expect(appJs).toContain('const SAC_SKI_CONFIG = {');
    for (const g of requiredGrades) {
      expect(appJs).toContain(`"${g}":`);
    }
  });

  it('includes conditional form groups for Skitouren SAC scale in index.html', () => {
    // Manual tour modal
    expect(indexHtml).toContain('id="skitour-grade-group"');
    expect(indexHtml).toContain('id="tour-skitour-grade"');
    // GPX modal
    expect(indexHtml).toContain('id="gpx-skitour-grade-group"');
    expect(indexHtml).toContain('id="gpx-tour-skitour-grade"');
    // Heatmap legend item
    expect(indexHtml).toMatch(/<div class="heatmap-legend-popover-item">[\s\S]*?background:\s*#14b8a6;[\s\S]*?Skitour/);
  });

  it('toggles conditional group visibility in app.js on sport change', () => {
    expect(appJs).toContain("ksGroup.classList.toggle('visible', sport.value === 'klettersteig')");
    expect(appJs).toContain("skiGroup.classList.toggle('visible', sport.value === 'skitour')");
    expect(appJs).toContain("skitourGroup.classList.toggle('visible', sp.value === 'skitour')");
  });

  it('provides badge and card styles for Skitour in style.css', () => {
    expect(css).toContain('.badge-skitour');
    expect(css).toContain('body.light-theme .badge-skitour');
    expect(css).toContain('.entry-card.sport-skitour');
  });

  it('returns appropriate styling and helpers for Skitour in app.js', () => {
    expect(appJs).toContain("if (clean === 'skitour' || clean === 'skitouren') return 'badge-skitour';");
    expect(appJs).toContain("if (clean === 'skitour' || clean === 'skitouren') return 'sport-skitour';");
    expect(appJs).toContain("if (clean === 'skitour' || clean === 'skitouren') return '#14b8a6';");
    expect(appJs).toContain("if (s.includes('skitour') || s.includes('ski')) return 'mountain-snow';");
  });

  it('saves and renders SAC ski touring grade badge in tour detail view, but not in card preview', () => {
    // Save logic
    expect(appJs).toContain("skiTourGrade: sportart === 'skitour' ? (document.getElementById('tour-skitour-grade')?.value || 'L-') : null");
    expect(appJs).toContain("const skiTourGrade = sportart === 'skitour' ? (document.getElementById('gpx-tour-skitour-grade')?.value || 'L-') : null;");
    expect(appJs).toContain("skiTourGrade: sportart === 'skitour' ? (document.getElementById('edit-tour-skitour-grade')?.value || currentModalItem.skiTourGrade || currentModalItem.skitourGrade || currentModalItem.sacGrade || 'L-') : null");
    // Detail render logic
    expect(appJs).toContain("const isSkitour = (tour.sportart || '').toLowerCase() === 'skitour'");
    expect(appJs).toContain('const skiConfig = (isSkitour && skiGrade && SAC_SKI_CONFIG[skiGrade])');
    // Card preview should NOT show difficulty pill
    expect(appJs).not.toMatch(/createTourCard[\s\S]*?vf-card-grade-pill/);
  });
});
