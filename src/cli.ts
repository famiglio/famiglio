/**
 * @file Parses and validates CLI arguments and executes the famiglio CLI without
 * process-level side effects.
 */

import { parseArgs } from 'node:util';

import type { ColorSupportLevel } from 'chalk';

import {
  type AdoptPromptAdapter,
  type AdoptStandardsArgs,
  parseAdoptStandardsArgs,
  runAdoptStandardsCommand,
} from './adopt-command.js';
import {
  type ConfigureArgs,
  parseConfigureArgs,
  runConfigureCommand,
} from './configure/command.js';
import type {
  ConfigurePromptAdapter,
  ConfigureToolId,
  PackageInstaller,
} from './configure/types.js';
import {
  renderAdoptStandardsHelp,
  renderConfigureHelp,
  renderConfigureToolHelp,
  renderHelp,
} from './help.js';
import type { RedeFetchOptions } from './rede-client.js';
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
export type ParsedCommand =
  | {
      /**
      Displays the top-level CLI help screen.
      */
      readonly kind: 'help';
    }
  | {
      /**
      Displays the help screen for `famiglio adopt standards`.
      */
      readonly kind: 'adopt-standards-help';
    }
  | {
      /**
      Runs the `famiglio adopt standards` workflow.
      */
      readonly kind: 'adopt-standards';
      /**
      Validated command options.
      */
      readonly options: AdoptStandardsArgs;
    }
  | {
      /**
      Displays the overview help screen for `famiglio configure`.
      */
      readonly kind: 'configure-help';
    }
  | {
      /**
      Displays the tool-specific help screen for `famiglio configure <tool>`.
      */
      readonly kind: 'configure-tool-help';
      /**
      Target tool identifier.
      */
      readonly tool: ConfigureToolId;
    }
  | {
      /**
      Runs the `famiglio configure` workflow.
      */
      readonly kind: 'configure';
      /**
      Validated configure command options.
      */
      readonly options: ConfigureArgs;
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
  /**
  Working directory override used by commands that inspect the repository.
  */
  cwd?: string;
  /**
  Optional GitHub fetch overrides for `adopt standards`.
  */
  redeFetch?: RedeFetchOptions;
  /**
  Optional interactive prompt adapter override for `adopt standards`.
  */
  promptAdapter?: AdoptPromptAdapter;
  /**
  Optional interactive prompt adapter override for `configure`.
  */
  configurePromptAdapter?: ConfigurePromptAdapter;
  /**
  Optional package installer override for `configure`.
  */
  packageInstaller?: PackageInstaller;
  /**
  Optional interactive TTY flag override for testing.
  */
  isInteractiveTty?: boolean;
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
 * Parses arguments starting with the `adopt` subcommand.
 * @param args Arguments following `adopt`.
 * @returns A {@link ParseCliResult}.
 */
function parseAdoptSubcommand(args: readonly string[]): ParseCliResult {
  const [target, ...rest] = args;

  if (target === undefined) {
    return {
      ok: false,
      message:
        'Missing target after "adopt". Use "famiglio adopt standards" or "famiglio adopt standards --help".',
    };
  }

  if (target === '-h' || target === '--help') {
    return { ok: true, command: { kind: 'adopt-standards-help' } };
  }

  if (target !== 'standards') {
    return {
      ok: false,
      message: `Unknown adopt target "${target}". Did you mean "famiglio adopt standards"?`,
    };
  }

  const parsed = parseAdoptStandardsArgs(rest);
  if (!parsed.ok) {
    return parsed;
  }

  if (parsed.help) {
    return { ok: true, command: { kind: 'adopt-standards-help' } };
  }

  return {
    ok: true,
    command: {
      kind: 'adopt-standards',
      options: parsed.options,
    },
  };
}

/**
 * Parses arguments starting with the `configure` subcommand.
 * @param args Arguments following `configure`.
 * @returns A {@link ParseCliResult}.
 */
function parseConfigureSubcommand(args: readonly string[]): ParseCliResult {
  const parsed = parseConfigureArgs(args);
  if (!parsed.ok) {
    return parsed;
  }

  if (parsed.help) {
    return {
      ok: true,
      command:
        parsed.tool === undefined
          ? { kind: 'configure-help' }
          : { kind: 'configure-tool-help', tool: parsed.tool },
    };
  }

  return {
    ok: true,
    command: {
      kind: 'configure',
      options: parsed.options,
    },
  };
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

  if (args[0] === 'adopt') {
    return parseAdoptSubcommand(args.slice(1));
  }

  if (args[0] === 'configure') {
    return parseConfigureSubcommand(args.slice(1));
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
 * @param options Optional IO writers, color level, and command dependency overrides.
 * @returns Promise resolving to `0` on success, or `1` when arguments or execution fail.
 */
export async function runCli(
  args: readonly string[],
  options?: RunCliOptions,
): Promise<number> {
  const io = options?.io ?? DEFAULT_IO;
  const theme = createTheme(options?.colorLevel);
  const parsed = parseCliArgs(args);

  if (!parsed.ok) {
    io.stderr(
      `${theme.error(`🔮 Error: ${parsed.message}`)}\n${theme.muted('🌙 Run famiglio --help to see available options.')}\n`,
    );
    return 1;
  }

  if (parsed.command.kind === 'help') {
    io.stdout(`${renderHelp(theme)}\n`);
    return 0;
  }

  if (parsed.command.kind === 'adopt-standards-help') {
    io.stdout(`${renderAdoptStandardsHelp(theme)}\n`);
    return 0;
  }

  if (parsed.command.kind === 'configure-help') {
    io.stdout(`${renderConfigureHelp(theme)}\n`);
    return 0;
  }

  if (parsed.command.kind === 'configure-tool-help') {
    io.stdout(`${renderConfigureToolHelp(parsed.command.tool, theme)}\n`);
    return 0;
  }

  if (parsed.command.kind === 'configure') {
    return runConfigureCommand(parsed.command.options, {
      stdout: io.stdout,
      stderr: io.stderr,
      theme,
      ...(options?.cwd !== undefined && { cwd: options.cwd }),
      ...(options?.configurePromptAdapter !== undefined && {
        promptAdapter: options.configurePromptAdapter,
      }),
      ...(options?.packageInstaller !== undefined && {
        installer: options.packageInstaller,
      }),
      ...(options?.isInteractiveTty !== undefined && {
        isInteractiveTty: options.isInteractiveTty,
      }),
    });
  }

  return runAdoptStandardsCommand(parsed.command.options, {
    stdout: io.stdout,
    stderr: io.stderr,
    theme,
    ...(options?.cwd !== undefined && { cwd: options.cwd }),
    ...(options?.redeFetch !== undefined && {
      redeFetch: options.redeFetch,
    }),
    ...(options?.promptAdapter !== undefined && {
      promptAdapter: options.promptAdapter,
    }),
    ...(options?.isInteractiveTty !== undefined && {
      isInteractiveTty: options.isInteractiveTty,
    }),
  });
}

/**
 * Runs the CLI entry point, catching unexpected runtime errors and returning a process exit code.
 * Assumes the configured `stderr` writer does not throw; errors thrown while writing to `stderr`
 * propagate to the caller.
 * @param args Raw CLI arguments (defaults to `process.argv.slice(2)`).
 * @param options Optional IO writers and color level overrides.
 * @returns Promise resolving to `0` on success, or `1` on validation or unexpected runtime errors.
 */
export async function runMain(
  args: readonly string[] = process.argv.slice(2),
  options?: RunCliOptions,
): Promise<number> {
  try {
    return await runCli(args, options);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    const writeError = options?.io?.stderr ?? DEFAULT_IO.stderr;
    writeError(`🔮 Unexpected error: ${message}\n`);
    return 1;
  }
}
