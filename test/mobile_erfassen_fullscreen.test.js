import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Mobile Erfassen Fullscreen & 15px Font Size', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf-8');
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf-8');

  it('Modals for Kletterei/Tour erfassen (#climb-manual-modal, #tour-manual-modal, #gpx-modal) are fullscreen on mobile', () => {
    // Overlay check
    expect(css).toMatch(/#climb-manual-modal\.modal-overlay,\s*#tour-manual-modal\.modal-overlay,\s*#gpx-modal\.modal-overlay\s*\{[^}]*width:\s*100vw\s*!important/);
    expect(css).toMatch(/#climb-manual-modal\.modal-overlay,\s*#tour-manual-modal\.modal-overlay,\s*#gpx-modal\.modal-overlay\s*\{[^}]*height:\s*100dvh\s*!important/);
    expect(css).toMatch(/#climb-manual-modal\.modal-overlay,\s*#tour-manual-modal\.modal-overlay,\s*#gpx-modal\.modal-overlay\s*\{[^}]*border-radius:\s*0\s*!important/);
    expect(css).toMatch(/#climb-manual-modal\.modal-overlay,\s*#tour-manual-modal\.modal-overlay,\s*#gpx-modal\.modal-overlay\s*\{[^}]*padding:\s*0\s*!important/);

    // Modal content check
    expect(css).toMatch(/#climb-manual-modal\s+\.modal-content[^{]*\{[^}]*width:\s*100vw\s*!important/);
    expect(css).toMatch(/#climb-manual-modal\s+\.modal-content[^{]*\{[^}]*height:\s*100dvh\s*!important/);
    expect(css).toMatch(/#climb-manual-modal\s+\.modal-content[^{]*\{[^}]*border-radius:\s*0\s*!important/);
    expect(css).toMatch(/#climb-manual-modal\s+\.modal-content[^{]*\{[^}]*display:\s*flex\s*!important/);
    expect(css).toMatch(/#climb-manual-modal\s+\.modal-content[^{]*\{[^}]*flex-direction:\s*column\s*!important/);

    // Excluded from standard floating popup rule
    expect(css).toContain(':not(#climb-manual-modal .modal-content)');
    expect(css).toContain(':not(#tour-manual-modal .modal-content)');
    expect(css).toContain(':not(#gpx-modal .modal-content)');
  });

  it('Input fields in mobile edit & erfassen forms have 15px font size matching textarea', () => {
    // Check input box font-size
    expect(css).toMatch(/\.edit-form\s+\.input-box[^{]*\{[^}]*font-size:\s*15px\s*!important/);
    expect(css).toMatch(/\.edit-form\s+\.input-box[^{]*\{[^}]*height:\s*42px\s*!important/);
    expect(css).toMatch(/\.edit-form\s+\.input-box::placeholder[^{]*\{[^}]*font-size:\s*15px\s*!important/);
  });

  it('Steppers, sliders, photo upload and buttons in mobile erfassen forms have 15px font size', () => {
    // Stepper display
    expect(css).toMatch(/\.filter-step-display[^{]*\{[^}]*font-size:\s*15px\s*!important/);
    expect(css).toMatch(/\.edit-stepper-row[^{]*\{[^}]*height:\s*42px\s*!important/);
    expect(css).toMatch(/\.filter-step-btn[^{]*\{[^}]*width:\s*36px\s*!important/);

    // Slider value
    expect(css).toMatch(/\.edit-slider-val[^{]*\{[^}]*font-size:\s*15px\s*!important/);

    // Photo upload text
    expect(css).toMatch(/\.image-upload-wrapper\s+div[^{]*\{[^}]*font-size:\s*15px\s*!important/);

    // Footer and action buttons
    expect(css).toMatch(/#climb-manual-modal\s+\.filter-btn-apply[^{]*\{[^}]*font-size:\s*15px\s*!important/);
  });

  it('Form labels and modal titles remain headings and do not take 15px content size', () => {
    expect(css).toMatch(/\.form-label[^{]*\{[^}]*text-transform:\s*uppercase\s*!important/);
    expect(css).not.toMatch(/\.edit-form\s+\.form-label[^{]*\{[^}]*font-size:\s*15px\s*!important/);
  });
});
