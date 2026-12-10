/**
 * @file Tests the public package entry point exports.
 */

import { describe, expect, it } from 'vitest';

import {
  BANNER_FONT,
  BANNER_TEXT,
  createTheme,
  MAX_ARG_COUNT,
  MAX_ARG_LENGTH,
  parseCliArgs,
  PURPLE_PALETTE,
  renderBanner,
  renderHelp,
  runCli,
  runMain,
} from '../src/index.js';

describe('package index exports', () => {
  it('exports the public CLI functions and constants', () => {
    expect(BANNER_TEXT).toBe('famiglio');
    expect(BANNER_FONT).toBe('ANSI Shadow');
    expect(MAX_ARG_COUNT).toBeGreaterThan(0);
    expect(MAX_ARG_LENGTH).toBeGreaterThan(0);
    expect(PURPLE_PALETTE.spellbook).toBe('#af5fff');
    expect(typeof createTheme).toBe('function');
    expect(typeof renderBanner).toBe('function');
    expect(typeof renderHelp).toBe('function');
    expect(typeof parseCliArgs).toBe('function');
    expect(typeof runCli).toBe('function');
    expect(typeof runMain).toBe('function');
  });
});
