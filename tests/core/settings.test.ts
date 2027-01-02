/**
 * @file Tests of the settings that come from the environment.
 */

import { describe, expect, it } from 'vitest';

import { readSettings } from '../../src/core/settings/read-settings.ts';

const terminal = {
  stdin: { isTTY: true },
  stdout: { isTTY: true },
  stderr: { isTTY: true },
};
const pipes = { stdin: {}, stdout: {}, stderr: {} };

describe('readSettings', () => {
  it.each([
    ['a terminal', {}, terminal, true],
    ['no terminal', {}, pipes, false],
    ['NO_COLOR', { NO_COLOR: '1' }, terminal, false],
    ['an empty NO_COLOR', { NO_COLOR: '' }, terminal, true],
    ['FORCE_COLOR', { FORCE_COLOR: '1' }, pipes, true],
    ['FORCE_COLOR=0', { FORCE_COLOR: '0' }, terminal, false],
    ['TERM=dumb', { TERM: 'dumb' }, terminal, false],
  ])('decides the colors with %s', (_name, env, streams, expected) => {
    const settings = readSettings(env, streams);

    expect(settings.colorStdout).toBe(expected);
    expect(settings.colorStderr).toBe(expected);
  });

  it('decides the colors of stdout and stderr apart', () => {
    const settings = readSettings(
      {},
      { stdin: {}, stdout: {}, stderr: { isTTY: true } },
    );

    expect(settings.colorStdout).toBe(false);
    expect(settings.colorStderr).toBe(true);
  });

  it('asks questions only when stdin and stderr are terminals', () => {
    expect(readSettings({}, terminal).interactive).toBe(true);
    expect(readSettings({}, { ...terminal, stdin: {} }).interactive).toBe(
      false,
    );
    expect(readSettings({}, { ...terminal, stderr: {} }).interactive).toBe(
      false,
    );
  });

  it.each([
    ['a terminal', {}, terminal, true],
    ['no terminal', {}, pipes, false],
    ['TERM=dumb', { TERM: 'dumb' }, terminal, false],
    ['CI', { CI: 'true' }, terminal, false],
    ['NO_COLOR', { NO_COLOR: '1' }, terminal, true],
  ])('decides if text can move with %s', (_name, env, streams, expected) => {
    expect(readSettings(env, streams).progress).toBe(expected);
  });

  it('reads PATH, and does not change after it', () => {
    const settings = readSettings({ PATH: '/bin' }, pipes);

    expect(settings.path).toBe('/bin');
    expect(Object.isFrozen(settings)).toBe(true);
  });
});
