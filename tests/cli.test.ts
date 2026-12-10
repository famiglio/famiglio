/**
 * @file Tests CLI argument parsing, validation limits, help parity, and error handling.
 */

import { describe, expect, it } from 'vitest';

import {
  type CliIo,
  MAX_ARG_COUNT,
  MAX_ARG_LENGTH,
  parseCliArgs,
  runCli,
  runMain,
} from '../src/cli.js';

interface CapturedIo {
  io: CliIo;
  stdout: () => string;
  stderr: () => string;
}

/**
 * Creates in-memory stdout and stderr capture buffers for CLI tests.
 * @returns Captured IO callbacks and string getters.
 */
function createCapturedIo(): CapturedIo {
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];

  return {
    io: {
      stdout: (text: string): void => {
        stdoutChunks.push(text);
      },
      stderr: (text: string): void => {
        stderrChunks.push(text);
      },
    },
    stdout: (): string => stdoutChunks.join(''),
    stderr: (): string => stderrChunks.join(''),
  };
}

describe('parseCliArgs', () => {
  it('resolves empty args, -h, and --help to the help command', () => {
    expect(parseCliArgs([])).toEqual({ ok: true, command: { kind: 'help' } });
    expect(parseCliArgs(['-h'])).toEqual({
      ok: true,
      command: { kind: 'help' },
    });
    expect(parseCliArgs(['--help'])).toEqual({
      ok: true,
      command: { kind: 'help' },
    });
  });

  it('rejects unknown flags and unexpected positional arguments', () => {
    const unknownLong = parseCliArgs(['--unknown']);
    const unknownShort = parseCliArgs(['-x']);
    const positional = parseCliArgs(['cast']);

    expect(unknownLong.ok).toBe(false);
    expect(unknownShort.ok).toBe(false);
    expect(positional.ok).toBe(false);
  });

  it('rejects argument arrays exceeding MAX_ARG_COUNT', () => {
    const tooMany = Array.from({ length: MAX_ARG_COUNT + 1 }, () => '--help');
    const result = parseCliArgs(tooMany);

    expect(result).toEqual({
      ok: false,
      message: `Too many arguments (${String(MAX_ARG_COUNT + 1)}). At most ${String(MAX_ARG_COUNT)} are allowed.`,
    });
  });

  it('rejects single arguments exceeding MAX_ARG_LENGTH', () => {
    const oversized = `--${'a'.repeat(MAX_ARG_LENGTH)}`;
    const result = parseCliArgs([oversized]);

    expect(result).toEqual({
      ok: false,
      message: `Argument exceeds the maximum length of ${String(MAX_ARG_LENGTH)} characters.`,
    });
  });
});

describe('runCli', () => {
  it.each<0 | 3>([0, 3])(
    'produces identical stdout for no args, -h, and --help at color level %i',
    (colorLevel) => {
      const bare = createCapturedIo();
      const shortFlag = createCapturedIo();
      const longFlag = createCapturedIo();

      expect(runCli([], { io: bare.io, colorLevel })).toBe(0);
      expect(runCli(['-h'], { io: shortFlag.io, colorLevel })).toBe(0);
      expect(runCli(['--help'], { io: longFlag.io, colorLevel })).toBe(0);

      expect(bare.stderr()).toBe('');
      expect(shortFlag.stderr()).toBe('');
      expect(longFlag.stderr()).toBe('');

      expect(bare.stdout()).not.toBe('');
      expect(shortFlag.stdout()).toBe(bare.stdout());
      expect(longFlag.stdout()).toBe(bare.stdout());
    },
  );

  it('writes an error to stderr and returns exit code 1 for unknown flags', () => {
    const captured = createCapturedIo();
    const exitCode = runCli(['--potion'], { io: captured.io, colorLevel: 0 });

    expect(exitCode).toBe(1);
    expect(captured.stdout()).toBe('');
    expect(captured.stderr()).toContain('🔮 Error:');
    expect(captured.stderr()).toContain('--potion');
    expect(captured.stderr()).toContain('famiglio --help');
  });

  it('writes an error to stderr and returns exit code 1 for unknown commands', () => {
    const captured = createCapturedIo();
    const exitCode = runCli(['summon'], { io: captured.io, colorLevel: 0 });

    expect(exitCode).toBe(1);
    expect(captured.stdout()).toBe('');
    expect(captured.stderr()).toContain('🔮 Error:');
    expect(captured.stderr()).toContain('famiglio --help');
  });
});

describe('runMain', () => {
  it('returns 0 on valid help invocation', () => {
    const captured = createCapturedIo();
    const exitCode = runMain(['--help'], { io: captured.io, colorLevel: 0 });

    expect(exitCode).toBe(0);
    expect(captured.stdout()).toContain('famiglio --help');
    expect(captured.stderr()).toBe('');
  });

  it('catches unexpected errors, writes to stderr, and returns 1', () => {
    const stderrChunks: string[] = [];
    const throwingIo: CliIo = {
      stdout: (): void => {
        throw new Error('broken pipe');
      },
      stderr: (text: string): void => {
        stderrChunks.push(text);
      },
    };

    const exitCode = runMain([], { io: throwingIo, colorLevel: 0 });

    expect(exitCode).toBe(1);
    expect(stderrChunks.join('')).toContain('🔮 Unexpected error: broken pipe');
  });
});
