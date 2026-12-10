/**
 * @file Tests CLI argument parsing, validation limits, help parity, subcommands, and error handling.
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

  it('resolves adopt standards and configure routes including help screens', () => {
    expect(parseCliArgs(['adopt', '--help'])).toEqual({
      ok: true,
      command: { kind: 'adopt-standards-help' },
    });
    expect(parseCliArgs(['adopt', 'standards', '-h'])).toEqual({
      ok: true,
      command: { kind: 'adopt-standards-help' },
    });
    expect(parseCliArgs(['adopt', 'standards', '--all'])).toEqual({
      ok: true,
      command: {
        kind: 'adopt-standards',
        options: { selection: { kind: 'all' } },
      },
    });
    expect(parseCliArgs(['configure', '--help'])).toEqual({
      ok: true,
      command: { kind: 'configure-help' },
    });
    expect(parseCliArgs(['configure', 'editor', '-h'])).toEqual({
      ok: true,
      command: { kind: 'configure-tool-help', tool: 'editor' },
    });
    expect(parseCliArgs(['configure', 'editor', '--vscode'])).toEqual({
      ok: true,
      command: {
        kind: 'configure',
        options: {
          tool: 'editor',
          force: false,
          toolOptions: { vscode: true },
        },
      },
    });
  });

  it('rejects incomplete or unknown adopt targets, unknown flags, and positional commands', () => {
    expect(parseCliArgs(['adopt']).ok).toBe(false);
    expect(parseCliArgs(['adopt', 'spells']).ok).toBe(false);
    expect(parseCliArgs(['--unknown']).ok).toBe(false);
    expect(parseCliArgs(['-x']).ok).toBe(false);
    expect(parseCliArgs(['cast']).ok).toBe(false);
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
    async (colorLevel) => {
      const bare = createCapturedIo();
      const shortFlag = createCapturedIo();
      const longFlag = createCapturedIo();

      expect(await runCli([], { io: bare.io, colorLevel })).toBe(0);
      expect(await runCli(['-h'], { io: shortFlag.io, colorLevel })).toBe(0);
      expect(await runCli(['--help'], { io: longFlag.io, colorLevel })).toBe(0);

      expect(bare.stderr()).toBe('');
      expect(shortFlag.stderr()).toBe('');
      expect(longFlag.stderr()).toBe('');

      expect(bare.stdout()).not.toBe('');
      expect(shortFlag.stdout()).toBe(bare.stdout());
      expect(longFlag.stdout()).toBe(bare.stdout());
    },
  );

  it('prints subcommand help for adopt standards --help', async () => {
    const captured = createCapturedIo();
    const exitCode = await runCli(['adopt', 'standards', '--help'], {
      io: captured.io,
      colorLevel: 0,
    });

    expect(exitCode).toBe(0);
    expect(captured.stderr()).toBe('');
    expect(captured.stdout()).toContain('famiglio adopt standards');
    expect(captured.stdout()).toContain('--category');
  });

  it('prints overview and per-tool help for configure', async () => {
    const overview = createCapturedIo();
    expect(
      await runCli(['configure', '--help'], {
        io: overview.io,
        colorLevel: 0,
      }),
    ).toBe(0);
    expect(overview.stderr()).toBe('');
    expect(overview.stdout()).toContain('famiglio configure');
    expect(overview.stdout()).toContain('renovate');

    const editorHelp = createCapturedIo();
    expect(
      await runCli(['configure', 'editor', '--help'], {
        io: editorHelp.io,
        colorLevel: 0,
      }),
    ).toBe(0);
    expect(editorHelp.stderr()).toBe('');
    expect(editorHelp.stdout()).toContain('famiglio configure editor');
    expect(editorHelp.stdout()).toContain('--vscode');
  });

  it('writes an error to stderr and returns exit code 1 for unknown flags', async () => {
    const captured = createCapturedIo();
    const exitCode = await runCli(['--potion'], {
      io: captured.io,
      colorLevel: 0,
    });

    expect(exitCode).toBe(1);
    expect(captured.stdout()).toBe('');
    expect(captured.stderr()).toContain('🔮 Error:');
    expect(captured.stderr()).toContain('--potion');
    expect(captured.stderr()).toContain('famiglio --help');
  });

  it('writes an error to stderr and returns exit code 1 for unknown commands', async () => {
    const captured = createCapturedIo();
    const exitCode = await runCli(['summon'], {
      io: captured.io,
      colorLevel: 0,
    });

    expect(exitCode).toBe(1);
    expect(captured.stdout()).toBe('');
    expect(captured.stderr()).toContain('🔮 Error:');
    expect(captured.stderr()).toContain('famiglio --help');
  });
});

describe('runMain', () => {
  it('returns 0 on valid help invocation', async () => {
    const captured = createCapturedIo();
    const exitCode = await runMain(['--help'], {
      io: captured.io,
      colorLevel: 0,
    });

    expect(exitCode).toBe(0);
    expect(captured.stdout()).toContain('famiglio --help');
    expect(captured.stderr()).toBe('');
  });

  it('catches unexpected errors, writes to stderr, and returns 1', async () => {
    const stderrChunks: string[] = [];
    const throwingIo: CliIo = {
      stdout: (): void => {
        throw new Error('broken pipe');
      },
      stderr: (text: string): void => {
        stderrChunks.push(text);
      },
    };

    const exitCode = await runMain([], { io: throwingIo, colorLevel: 0 });

    expect(exitCode).toBe(1);
    expect(stderrChunks.join('')).toContain('🔮 Unexpected error: broken pipe');
  });
});
