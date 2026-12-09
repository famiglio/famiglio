/**
 * @file Tests the figlet ASCII banner renderer.
 */

import { describe, expect, it } from 'vitest';

import { BANNER_FONT, BANNER_TEXT, renderBanner } from '../src/banner.js';
import { createTheme } from '../src/theme.js';

describe('renderBanner', () => {
  it('renders a multi-line ASCII header for famiglio without trailing blank lines', () => {
    const banner = renderBanner(createTheme(0));
    const lines = banner.split('\n');

    expect(BANNER_TEXT).toBe('famiglio');
    expect(BANNER_FONT).toBe('ANSI Shadow');
    expect(lines.length).toBeGreaterThanOrEqual(4);
    expect(lines.at(-1)?.trim()).not.toBe('');
  });

  it('applies truecolor purple gradient styling when color level is 3', () => {
    const plain = renderBanner(createTheme(0));
    const styled = renderBanner(createTheme(3));

    expect(styled).toContain('\u{1B}[38;2;');
    expect(styled.split('\n')).toHaveLength(plain.split('\n').length);
  });
});
