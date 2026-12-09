/**
 * @file Tests the witchy purple help output composition.
 */

import { describe, expect, it } from 'vitest';

import { renderBanner } from '../src/banner.js';
import { renderHelp } from '../src/help.js';
import { createTheme } from '../src/theme.js';

describe('renderHelp', () => {
  it('includes the figlet banner, witchy emojis, usage, options, and examples', () => {
    const theme = createTheme(0);
    const output = renderHelp(theme);

    expect(output).toContain(renderBanner(theme));
    expect(output).toContain('🔮');
    expect(output).toContain('✨');
    expect(output).toContain('📜 Usage');
    expect(output).toContain('famiglio [options]');
    expect(output).toContain('🪄 Options');
    expect(output).toContain('-h, --help');
    expect(output).toContain('✨ Examples');
    expect(output).toContain('famiglio -h');
    expect(output).toContain('famiglio --help');
    expect(output).toContain('🌙');
  });

  it('includes ANSI purple styling when rendered with truecolor theme', () => {
    const output = renderHelp(createTheme(3));

    expect(output).toContain('\u{1B}[38;2;');
  });
});
