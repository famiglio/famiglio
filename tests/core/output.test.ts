/**
 * @file Tests of what a slow step prints, in a terminal and without one.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createOutput } from '../../src/core/output/create-output.ts';
import type { Output } from '../../src/core/output/output.ts';
import { progressText } from '../../src/core/output/progress-text.ts';
import {
  type Collector,
  collector,
  ESC,
  HIDE_CURSOR,
  SHOW_CURSOR,
} from '../helpers.ts';

/**
 * Characters that change the terminal, and must not come from a program.
 */
const BELL = '\u{7}';
const BACKWARDS = '\u{202E}';

/**
 * Makes an output without colors.
 * @param isTerminal - True when stderr shows text that moves.
 * @returns The output, and its stderr.
 */
function makeOutput(isTerminal: boolean): {
  output: Output;
  stderr: Collector;
} {
  const stderr = collector(isTerminal);
  const output = createOutput(
    { stdout: collector(isTerminal), stderr },
    { colorStdout: false, colorStderr: false, progress: isTerminal },
  );

  return { output, stderr };
}

describe('a slow step', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // The spinner looks at the real environment, which is different in CI.
    vi.stubEnv('CI', undefined);
    vi.stubEnv('TERM', 'xterm');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('shows the time and the last line in a terminal, then one plain line', async () => {
    const { output, stderr } = makeOutput(true);
    const result = output.during('Installing', async (onLine) => {
      onLine('added 1');
      onLine('added 2');
      onLine(`${ESC}[90m│${ESC}[39m`);
      await new Promise((resolve) => {
        setTimeout(resolve, 65_000);
      });

      return 'moon';
    });

    await vi.advanceTimersByTimeAsync(5000);
    expect(stderr.text).toContain('Installing (0s)');
    expect(stderr.text).toContain('Installing (4s) · added 2');
    expect(stderr.text).not.toContain('added 1');
    expect(stderr.text).not.toContain('☾');

    await vi.advanceTimersByTimeAsync(60_000);
    await expect(result).resolves.toBe('moon');
    expect(stderr.text).toContain('Installing (1m 04s)');
    expect(stderr.text.endsWith('☾ Installing\n')).toBe(true);
    expect(stderr.text.lastIndexOf(SHOW_CURSOR)).toBeGreaterThan(
      stderr.text.lastIndexOf(HIDE_CURSOR),
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops the spinner and gives the error, when the work fails', async () => {
    const { output, stderr } = makeOutput(true);
    const error = new Error('no network');

    await expect(
      output.during('Installing', async () => {
        throw error;
      }),
    ).rejects.toBe(error);
    expect(stderr.text.endsWith('☾ Installing\n')).toBe(true);
    expect(stderr.text).toContain(SHOW_CURSOR);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('prints only its line without a terminal, before the work', async () => {
    const { output, stderr } = makeOutput(false);

    await output.during('Installing', async (onLine) => {
      expect(stderr.text).toBe('☾ Installing\n');
      onLine('added 1');
    });
    expect(stderr.text).toBe('☾ Installing\n');
  });
});

describe('progressText', () => {
  it.each([
    ['no line', 0, '', 80, 'Step (0s)'],
    ['a line', 59_999, 'added 1', 80, 'Step (59s) · added 1'],
    ['minutes', 125_000, '', 80, 'Step (2m 05s)'],
    ['colors', 0, `${ESC}[31mred${ESC}[0m`, 80, 'Step (0s) · red'],
    ['a line that is only a command', 0, `${ESC}[2J`, 80, 'Step (0s)'],
    ['a bell and a tab', 0, `a${BELL}b\tc`, 80, 'Step (0s) · a b c'],
    ['text that goes backwards', 0, `a${BACKWARDS}b`, 80, 'Step (0s) · a b'],
    ['a long line', 0, 'x'.repeat(50), 23, 'Step (0s) · xxxxxxx…'],
    ['a line that just fits', 0, 'x'.repeat(8), 23, 'Step (0s) · xxxxxxxx'],
    [
      'an emoji at the cut',
      0,
      '🌙'.repeat(9),
      23,
      'Step (0s) · 🌙🌙🌙🌙🌙🌙🌙…',
    ],
    ['almost no room', 0, 'x', 1, '…'],
  ])('writes one line with %s', (_name, time, line, columns, expected) => {
    expect(progressText('Step', time, line, columns)).toBe(expected);
  });
});
