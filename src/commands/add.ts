/**
 * @file `famiglio add`: adds parts to a project that exists. For now, the only
 *   part is the standards of rede.
 */

import type { Command, CommandContext } from '../core/args.ts';
import { EXIT, Problem, UsageError } from '../core/errors.ts';
import { checkPrograms, run } from '../core/process.ts';
import { createPrompter } from '../core/prompt.ts';
import { downloadRede, type Rede, type Standard } from '../core/rede.ts';
import { type AddResult, addStandards } from '../core/standards.ts';

/**
 * The parts that `add` knows.
 */
const PARTS = ['standards'] as const;

/**
 * The `add` command.
 */
export const add: Command = {
  name: 'add',
  args: '<part> [names...]',
  summary: `Add parts to a project that exists: ${PARTS.join(', ')}`,
  options: {
    for: { type: 'string', multiple: true },
    force: { type: 'boolean' },
  },
  optionHelp: {
    for: 'Add the standards for a kind of project, such as node or all',
    force: 'Replace the files that somebody edited',
  },
  async run({ positionals, values, usage }, context) {
    const [part, ...names] = positionals;

    if (PARTS.every((known) => known !== part)) {
      const problem =
        part === undefined ? 'a part is missing' : `"${part}" is not a part`;

      throw new UsageError(
        `${problem}. Use one of: ${PARTS.join(', ')}.`,
        usage,
      );
    }

    const kinds = Array.isArray(values['for']) ? values['for'].map(String) : [];
    const isMustAsk = names.length === 0 && kinds.length === 0;

    if (isMustAsk && !context.settings.interactive) {
      throw new UsageError(
        'the standards are missing: without a terminal, famiglio cannot ask for them. Give their names, or --for.',
        usage,
      );
    }

    await checkPrograms(
      [{ program: 'git', why: 'to get the standards' }],
      context.settings.path,
    );

    const project = await projectFolder(context);
    const { output } = context;

    output.step('Getting the latest standards of rede');

    const rede = await downloadRede(context.env);
    const chosen = isMustAsk
      ? await askStandards(rede, usage, context)
      : chooseStandards(rede, names, kinds, usage);
    const result = await addStandards(
      project,
      rede,
      chosen,
      values['force'] === true,
    );

    report(result, rede.version, context);

    if (result.kept.length > 0) {
      throw new Problem({
        what: `These standards stay as they are: ${result.kept.join(', ')}.`,
        why: 'Their text is not the one that famiglio wrote, so somebody can have edited them.',
        next: 'Move the changes of the project to docs/standards/<standard>.local.md, then run the command again with --force.',
      });
    }

    return EXIT.ok;
  },
};

/**
 * Finds the main folder of the project.
 * @param context - The folder that the person is in, and the environment.
 * @returns The absolute path of the main folder of the Git repository.
 * @throws {Problem} Outside a Git repository.
 */
async function projectFolder(context: CommandContext): Promise<string> {
  const result = await run('git', ['rev-parse', '--show-toplevel'], {
    cwd: context.cwd,
    env: context.env,
  });
  const folder = result.stdout.trim();

  if (folder === '' || result.code !== 0) {
    throw new Problem({
      what: `${context.cwd} is not in a Git repository.`,
      why: 'famiglio adds parts only to a project in Git, where you can see and undo each change.',
      next: 'Go to the folder of the project, or run git init in it.',
    });
  }

  return folder;
}

/**
 * Chooses the standards by name and by kind of project.
 * @param rede - The standards to choose from.
 * @param names - What the person typed, such as `git-commits`.
 * @param kinds - The kinds of project, each with the standards for `all`.
 * @param usage - The usage of the command, for the error.
 * @returns The standards, in the order of rede.
 * @throws {UsageError} When a name or a kind does not exist.
 */
export function chooseStandards(
  rede: Rede,
  names: readonly string[],
  kinds: readonly string[],
  usage: string,
): Standard[] {
  const knownNames = rede.standards.map(({ name }) => name);
  const knownKinds = [
    ...new Set(rede.standards.flatMap(({ appliesTo }) => appliesTo)),
  ];

  for (const name of names) {
    if (!knownNames.includes(name)) {
      throw new UsageError(
        `"${name}" is not a standard of rede. Use one of: ${knownNames.join(', ')}.`,
        usage,
      );
    }
  }

  for (const kind of kinds) {
    if (!knownKinds.includes(kind)) {
      throw new UsageError(
        `"${kind}" is not a kind of project. Use one of: ${knownKinds.join(', ')}.`,
        usage,
      );
    }
  }

  return rede.standards.filter(
    ({ name, appliesTo }) =>
      names.includes(name) ||
      (kinds.length > 0 &&
        appliesTo.some((kind) => kind === 'all' || kinds.includes(kind))),
  );
}

/**
 * Shows the standards, and asks which ones to add, by number or by name.
 * @param rede - The standards to choose from.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns The standards that the person chose.
 */
async function askStandards(
  rede: Rede,
  usage: string,
  context: CommandContext,
): Promise<Standard[]> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });

  const lines = rede.standards.map(
    ({ title, name, appliesTo }, index) =>
      `  ${String(index + 1).padStart(2)}. ${title} (${name}), for ${appliesTo.join(', ')}\n`,
  );

  context.stderr.write(lines.join(''));

  try {
    const answer = await prompter.text({
      message: 'Standards to add, by number or name, with spaces between them',
      option: '[names...] or --for',
    });
    const names = answer
      .split(/[\s,]+/)
      .filter((word) => word !== '')
      .map((word) =>
        /^\d+$/.test(word)
          ? (rede.standards[Number(word) - 1]?.name ?? word)
          : word,
      );

    return chooseStandards(rede, names, [], usage);
  } finally {
    prompter.close();
  }
}

/**
 * Prints what happened to the standards.
 * @param result - What happened.
 * @param version - The version of rede.
 * @param context - Where to print it.
 */
function report(
  result: AddResult,
  version: string,
  context: CommandContext,
): void {
  const { output } = context;
  const { added, updated, unchanged, missingLinks } = result;

  if (added.length > 0) {
    output.done(`Added from rede ${version}: ${added.join(', ')}`);
  }

  if (updated.length > 0) {
    output.done(`Updated to rede ${version}: ${updated.join(', ')}`);
  }

  if (unchanged.length > 0) {
    output.done(`Already the same as rede ${version}: ${unchanged.join(', ')}`);
  }

  if (missingLinks.length > 0) {
    output.warn(
      `they link to standards that the project does not have. To add them: famiglio add standards ${missingLinks.join(' ')}`,
    );
  }
}
