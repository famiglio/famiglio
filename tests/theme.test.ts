/**
 * @file Tests the purple witchy theme palette and Chalk color-level behavior.
 */

import { describe, expect, it } from 'vitest';

import { createTheme, PURPLE_PALETTE } from '../src/theme.js';

describe('createTheme', () => {
  it('exposes the expected purple palette hex codes', () => {
    expect(PURPLE_PALETTE.spellbook).toBe('#af5fff');
    expect(PURPLE_PALETTE.deepViolet).toBe('#6d28d9');
    expect(PURPLE_PALETTE.errorRose).toBe('#f43f5e');
  });

  it('returns plain unstyled text when color level is 0', () => {
    const theme = createTheme(0);

    expect(theme.bannerLine('famiglio', 0, 6)).toBe('famiglio');
    expect(theme.heading('Usage')).toBe('Usage');
    expect(theme.tagline('Familiar')).toBe('Familiar');
    expect(theme.command('famiglio')).toBe('famiglio');
    expect(theme.option('--help')).toBe('--help');
    expect(theme.muted('details')).toBe('details');
    expect(theme.accent('spell')).toBe('spell');
    expect(theme.error('oops')).toBe('oops');
  });

  it('emits truecolor ANSI escape sequences when color level is 3', () => {
    const theme = createTheme(3);

    const topLine = theme.bannerLine('top', 0, 6);
    const bottomLine = theme.bannerLine('bottom', 5, 6);
    const heading = theme.heading('Usage');
    const error = theme.error('failed');

    expect(topLine).toContain('\u{1B}[38;2;');
    expect(bottomLine).toContain('\u{1B}[38;2;');
    expect(topLine).not.toBe(bottomLine);
    expect(heading).toContain('\u{1B}[38;2;175;95;255m');
    expect(error).toContain('\u{1B}[38;2;244;63;94m');
  });

  it('handles single-line banners and out-of-range indices safely', () => {
    const theme = createTheme(3);

    expect(theme.bannerLine('only', 0, 1)).toContain('only');
    expect(theme.bannerLine('negative', -5, 4)).toContain('negative');
    expect(theme.bannerLine('overflow', 99, 4)).toContain('overflow');
  });
});
