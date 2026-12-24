/**
 * @file Writes the help of one command.
 */

import type { Command } from './command.ts';

/**
 * Writes the help of one command.
 * @param command - The command to explain, with its options.
 * @returns The help, which ends with a new line.
 */
export function commandHelp(command: Command): string {
  // Make two columns: how to write the option, and what it does.
  const entries = Object.entries(command.options).map(([name, option]) => {
    const short = option.short ? `-${option.short}, ` : ' '.repeat(4);
    const value = option.type === 'string' ? ` <${name}>` : '';

    // `parseArgs` reads `--no-<name>` as "turn it off", so an option that is on
    // by default has only that use.
    const flag = option.default === true ? `no-${name}` : name;

    return [
      `${short}--${flag}${value}`,
      command.optionHelp[name] ?? '',
    ] as const;
  });

  entries.push(['-h, --help', 'Show this help']);

  // The longest option decides where the second column starts.
  const width = Math.max(...entries.map(([flag]) => flag.length));

  return [
    `Usage: famiglio ${command.name} ${command.args} [options]`.replace(
      '  ',
      ' ',
    ),
    '',
    `${command.summary}.`,
    '',
    'Options:',
    ...entries.map(([flag, help]) => `  ${flag.padEnd(width)}  ${help}`),
    ...(command.note === undefined ? [] : ['', command.note]),
    '',
  ].join('\n');
}
