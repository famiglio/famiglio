/**
 * @file Tests the public package entry point exports.
 */

import { describe, expect, it } from 'vitest';

import {
  applyAdoptedStandards,
  BANNER_FONT,
  BANNER_TEXT,
  CATEGORY_LABELS,
  createTheme,
  DEFAULT_REDE_REPOSITORY,
  fetchLatestRedeTag,
  fetchStandardFiles,
  fetchStandardsCatalog,
  MAX_ARG_COUNT,
  MAX_ARG_LENGTH,
  parseAdoptStandardsArgs,
  parseCliArgs,
  parseStandardsIndex,
  PURPLE_PALETTE,
  renderAdoptStandardsHelp,
  renderBanner,
  renderHelp,
  resolveRepoRoot,
  resolveStandardsDir,
  runAdoptStandardsCommand,
  runCli,
  runMain,
  STANDARD_CATEGORIES,
} from '../src/index.js';

describe('package index exports', () => {
  it('exports the public CLI and standards adoption functions and constants', () => {
    expect(BANNER_TEXT).toBe('famiglio');
    expect(BANNER_FONT).toBe('ANSI Shadow');
    expect(DEFAULT_REDE_REPOSITORY).toBe('famiglio/rede');
    expect(STANDARD_CATEGORIES).toHaveLength(5);
    expect(CATEGORY_LABELS.workflow).toBe('Workflow');
    expect(MAX_ARG_COUNT).toBeGreaterThan(0);
    expect(MAX_ARG_LENGTH).toBeGreaterThan(0);
    expect(PURPLE_PALETTE.spellbook).toBe('#af5fff');
    expect(typeof createTheme).toBe('function');
    expect(typeof renderBanner).toBe('function');
    expect(typeof renderHelp).toBe('function');
    expect(typeof renderAdoptStandardsHelp).toBe('function');
    expect(typeof parseCliArgs).toBe('function');
    expect(typeof parseAdoptStandardsArgs).toBe('function');
    expect(typeof runCli).toBe('function');
    expect(typeof runMain).toBe('function');
    expect(typeof runAdoptStandardsCommand).toBe('function');
    expect(typeof fetchLatestRedeTag).toBe('function');
    expect(typeof fetchStandardsCatalog).toBe('function');
    expect(typeof fetchStandardFiles).toBe('function');
    expect(typeof parseStandardsIndex).toBe('function');
    expect(typeof resolveRepoRoot).toBe('function');
    expect(typeof resolveStandardsDir).toBe('function');
    expect(typeof applyAdoptedStandards).toBe('function');
  });
});
