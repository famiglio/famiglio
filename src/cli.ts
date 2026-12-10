/**
 * @file Parses and validates CLI arguments and executes the famiglio CLI without
 * process-level side effects.
 */

import { parseArgs } from 'node:util';

import type { ColorSupportLevel } from 'chalk';

import { renderHelp } from './help.js';
import { createTheme } from './theme.js';

/**
 * Maximum number of command-line arguments accepted before rejecting input.
 */
export const MAX_ARG_COUNT = 64;

/**
 * Maximum character length of a single command-line argument.
 */
export const MAX_ARG_LENGTH = 256;

/**
 * Validated command resolved from CLI arguments.
 */
export type ParsedCommand = {
  /**
  Action to execute.
  */
  readonly kind: 'help';
};

/**
 * Result of parsing and validating CLI arguments.
 */
export type ParseCliResult =
  | {
      /**
      Indicates argument parsing succeeded.
      */
      readonly ok: true;
      /**
      Resolved command to run.
      */
      readonly command: ParsedCommand;
    }
  | {
      /**
      Indicates argument parsing failed validation.
      */
      readonly ok: false;
      /**
      Clear human-readable explanation of the invalid input.
      */
      readonly message: string;
    };

/**
 * Output streams used by {@link runCli}.
 */
export interface CliIo {
  /**
  Writes standard output text.
  */
  stdout: (text: string) => void;
  /**
  Writes standard error text.
  */
  stderr: (text: string) => void;
}

/**
 * Options for running the CLI programmatically.
 */
export interface RunCliOptions {
  /**
  Custom stdout and stderr writers for testing or embedding.
  */
  io?: CliIo;
  /**
  Explicit Chalk color support level (`0`–`3`).
  */
  colorLevel?: ColorSupportLevel;
}

const DEFAULT_IO: CliIo = {
  stdout: (text: string): void => {
    process.stdout.write(text);
  },
  stderr: (text: string): void => {
    process.stderr.write(text);
  },
};

/**
 * Checks whether an error was thrown by Node.js `parseArgs` argument validation.
 * @param error Caught error value.
 * @returns True when the error is a `TypeError` with an `ERR_PARSE_ARGS_` code.
 */
function isParseArgsError(error: unknown): error is TypeError {
  return (
    error instanceof TypeError &&
    'code' in error &&
    typeof error.code === 'string' &&
    error.code.startsWith('ERR_PARSE_ARGS_')
  );
}

/**
 * Parses and strictly validates raw CLI arguments using Node.js `parseArgs`.
 * @param args Raw arguments excluding the Node executable and script path.
 * @returns A {@link ParseCliResult} describing either the resolved command or a validation error.
 */
export function parseCliArgs(args: readonly string[]): ParseCliResult {
  if (args.length > MAX_ARG_COUNT) {
    return {
      ok: false,
      message: `Too many arguments (${String(args.length)}). At most ${String(MAX_ARG_COUNT)} are allowed.`,
    };
  }

  for (const arg of args) {
    if (arg.length > MAX_ARG_LENGTH) {
      return {
        ok: false,
        message: `Argument exceeds the maximum length of ${String(MAX_ARG_LENGTH)} characters.`,
      };
    }
  }

  try {
    parseArgs({
      args: [...args],
      options: {
        help: {
          type: 'boolean',
          short: 'h',
        },
      },
      strict: true,
      allowPositionals: false,
    });
  } catch (error: unknown) {
    // Convert expected node:util parseArgs validation errors into user-facing results.
    if (isParseArgsError(error)) {
      return {
        ok: false,
        message: error.message,
      };
    }
    throw error;
  }

  return {
    ok: true,
    command: { kind: 'help' },
  };
}

/**
 * Runs the famiglio CLI with the supplied arguments and returns an exit code.
 * @param args Raw CLI arguments (typically `process.argv.slice(2)`).
 * @param options Optional IO writers and color level overrides.
 * @returns `0` on success, or `1` when arguments are invalid.
 */
export function runCli(
  args: readonly string[],
  options?: RunCliOptions,
): number {
  const io = options?.io ?? DEFAULT_IO;
  const theme = createTheme(options?.colorLevel);
  const parsed = parseCliArgs(args);

  if (!parsed.ok) {
    io.stderr(
      `${theme.error(`🔮 Error: ${parsed.message}`)}\n${theme.muted('🌙 Run famiglio --help to see available options.')}\n`,
    );
    return 1;
  }

  io.stdout(`${renderHelp(theme)}\n`);
  return 0;
}

/**
 * Runs the CLI entry point, catching unexpected runtime errors and returning a process exit code.
 * Assumes the configured `stderr` writer does not throw; errors thrown while writing to `stderr`
 * propagate to the caller.
 * @param args Raw CLI arguments (defaults to `process.argv.slice(2)`).
 * @param options Optional IO writers and color level overrides.
 * @returns `0` on success, or `1` on validation or unexpected runtime errors.
 */
export function runMain(
  args: readonly string[] = process.argv.slice(2),
  options?: RunCliOptions,
): number {
  try {
    return runCli(args, options);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const writeError = options?.io?.stderr ?? DEFAULT_IO.stderr;
    writeError(`🔮 Unexpected error: ${message}\n`);
    return 1;
  }
}
