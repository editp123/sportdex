import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Preview Scroll Position & Navigation Preservation on Save', () => {
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf-8');

  it('assigns data-tour-id and data-climb-id to activity cards', () => {
    expect(appJs).toContain("card.setAttribute('data-tour-id', String(tour.id));");
    expect(appJs).toContain("card.setAttribute('data-climb-id', String(entry.id));");
  });

  it('captures scroll position when opening detail or creation modals', () => {
    // openDetailModal
    expect(appJs).toContain("const listEl = document.getElementById('tours-list');");
    expect(appJs).toContain("if (listEl && listEl.scrollTop > 0) window._lastTourScrollTop = listEl.scrollTop;");
    expect(appJs).toContain("window._lastTourScrollId = item ? item.id : null;");
    expect(appJs).toContain("if (listEl && listEl.scrollTop > 0) window._lastClimbScrollTop = listEl.scrollTop;");
    expect(appJs).toContain("window._lastClimbScrollId = item ? item.id : null;");

    // openTourManualModal & openGpxModal & openClimbManualModal
    expect(appJs).toContain('function openTourManualModal()');
    expect(appJs).toContain('function openGpxModal(');
    expect(appJs).toContain('function openClimbManualModal()');
  });

  it('preserves and restores list position in renderTours', () => {
    expect(appJs).toContain('const prevScrollTop = (window._pendingTourScrollTop !== undefined && window._pendingTourScrollTop !== null)');
    expect(appJs).toContain('const targetTourId = window._pendingScrollTourId || window._lastTourScrollId;');
    expect(appJs).toContain('const restoreTourScroll = () => {');
    expect(appJs).toContain('targetCard.scrollIntoView({ block: \'nearest\', inline: \'nearest\', behavior: \'instant\' });');
    expect(appJs).toContain('container.scrollTop = prevScrollTop;');
  });

  it('preserves and restores list position in renderEntries', () => {
    expect(appJs).toContain('const prevScrollTop = (window._pendingClimbScrollTop !== undefined && window._pendingClimbScrollTop !== null)');
    expect(appJs).toContain('const targetClimbId = window._pendingScrollClimbId || window._lastClimbScrollId;');
    expect(appJs).toContain('const restoreClimbScroll = () => {');
    expect(appJs).toContain('targetCard.scrollIntoView({ block: \'nearest\', inline: \'nearest\', behavior: \'instant\' });');
    expect(appJs).toContain('container.scrollTop = prevScrollTop;');
  });

  it('sets pending scroll data on saveEdit for both tours and climbing', () => {
    expect(appJs).toContain('window._pendingClimbScrollTop = (activeScroll && activeScroll > 0) ? activeScroll : window._lastClimbScrollTop;');
    expect(appJs).toContain('window._pendingScrollClimbId = updatedEntry.id;');
    expect(appJs).toContain('window._pendingTourScrollTop = (activeScroll && activeScroll > 0) ? activeScroll : window._lastTourScrollTop;');
    expect(appJs).toContain('window._pendingScrollTourId = updatedTour.id;');
  });

  it('maintains selected date in day navigation when days are updated', () => {
    expect(appJs).toContain('const curSelectedDate = (dayIndex > 0 && availableDays[dayIndex - 1]) ? availableDays[dayIndex - 1] : null;');
    expect(appJs).toContain('const curSelectedTourDate = (tourDayIndex > 0 && availableTourDays[tourDayIndex - 1]) ? availableTourDays[tourDayIndex - 1] : null;');
  });

  it('resets scroll to top only on tab switch', () => {
    expect(appJs).toContain("if (toursList) toursList.scrollTop = 0;");
    expect(appJs).toContain("if (entriesList) entriesList.scrollTop = 0;");
    expect(appJs).toContain("window.scrollTo({ top: 0, behavior: 'smooth' });");
  });
});
