/**
 * @file `famiglio add`: adds parts to a project that exists. For now, the
 *   parts are the standards and the plugin of rede, and the agent skills of the
 *   other tools.
 */

import type { Command, CommandContext, CommandInput } from '../core/args.ts';
import { EXIT, Problem, UsageError } from '../core/errors.ts';
import {
  addToProject,
  CLAUDE_SETTINGS,
  installForUser,
} from '../core/plugin.ts';
import { checkPrograms, run } from '../core/process.ts';
import { createPrompter } from '../core/prompt.ts';
import { downloadRede, type Rede, type Standard } from '../core/rede.ts';
import {
  editedSkills,
  installSkills,
  parseSkills,
  SKILLS,
  type SkillSource,
  TELEMETRY_NOTE,
} from '../core/skills.ts';
import { type AddResult, addStandards } from '../core/standards.ts';

/**
 * The parts that `add` knows.
 */
const PARTS = ['standards', 'plugin', 'skills'] as const;

/**
 * Where the plugin can go. The first one is the default.
 */
const SCOPES = ['project', 'user'] as const;

type Scope = (typeof SCOPES)[number];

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
    scope: { type: 'string' },
  },
  optionHelp: {
    for: 'standards: add the ones for a kind of project, such as node or all',
    force: 'standards, skills: replace the files that somebody edited',
    scope:
      'plugin: install it in the project, or for the user (default: project)',
  },
  note: TELEMETRY_NOTE,
  async run(input, context) {
    const [part, ...names] = input.positionals;

    switch (part) {
      case 'standards': {
        return addStandardsPart(names, input, context);
      }

      case 'plugin': {
        return addPluginPart(names, input, context);
      }

      case 'skills': {
        return addSkillsPart(names, input, context);
      }

      default: {
        const problem =
          part === undefined ? 'a part is missing' : `"${part}" is not a part`;

        throw new UsageError(
          `${problem}. Use one of: ${PARTS.join(', ')}.`,
          input.usage,
        );
      }
    }
  },
};

/**
 * Refuses the options that are only for another part, so that a mistake does
 * not pass in silence.
 * @param part - The part that the person asked for.
 * @param options - The names of the options that it does not have.
 * @param input - The options that the person gave.
 * @throws {UsageError} When one of them is there.
 */
function refuseOptions(
  part: string,
  options: readonly string[],
  input: CommandInput,
): void {
  for (const option of options) {
    if (input.values[option] !== undefined) {
      throw new UsageError(
        `--${option} does not work with "add ${part}"`,
        input.usage,
      );
    }
  }
}

/**
 * Adds the plugin of rede to Claude Code.
 * @param names - The arguments after `plugin`: there must be none.
 * @param input - The options of the command.
 * @param context - The folder, the output and the settings.
 * @returns The exit code.
 */
async function addPluginPart(
  names: readonly string[],
  input: CommandInput,
  context: CommandContext,
): Promise<number> {
  refuseOptions('plugin', ['for', 'force'], input);

  if (names.length > 0) {
    throw new UsageError(
      `"${names.join(' ')}" is too much: "add plugin" takes no names`,
      input.usage,
    );
  }

  const given = input.values['scope'];
  const asked = SCOPES.find((scope) => scope === given);

  if (given !== undefined && asked === undefined) {
    throw new UsageError(
      `"${String(given)}" is not a scope. Use one of: ${SCOPES.join(', ')}.`,
      input.usage,
    );
  }

  await checkPrograms(
    [{ program: 'claude', why: 'to use the plugin' }],
    context.settings.path,
  );

  const scope = asked ?? (await askScope(input.usage, context));
  const { output } = context;

  if (scope === 'user') {
    output.step('Installing the plugin of rede for you');
    await installForUser(context.cwd, context.env);
    output.done('Claude Code has the plugin of rede in all your projects');

    return EXIT.ok;
  }

  const project = await projectFolder(context);
  const isChanged = (await addToProject(project)) === 'changed';

  output.done(
    isChanged
      ? `Added the plugin of rede to ${CLAUDE_SETTINGS}`
      : `${CLAUDE_SETTINGS} already has the plugin of rede`,
  );

  if (isChanged) {
    output.step(
      'Commit the file, so that everyone gets the plugin when they trust the project in Claude Code',
    );
  }

  return EXIT.ok;
}

/**
 * Adds the agent skills of the tools, or updates them.
 * @param names - What the person typed after `skills`.
 * @param input - The options of the command.
 * @param context - The folder, the output and the settings.
 * @returns The exit code.
 */
async function addSkillsPart(
  names: readonly string[],
  input: CommandInput,
  context: CommandContext,
): Promise<number> {
  const { output, settings } = context;

  refuseOptions('skills', ['for', 'scope'], input);

  const given = parseSkills(names.join(' '), input.usage);

  if (given.length === 0 && !settings.interactive) {
    throw new UsageError(
      `the names are missing: without a terminal, famiglio cannot ask for them. Give one or more of: ${SKILLS.join(', ')}.`,
      input.usage,
    );
  }

  await checkPrograms(
    [{ program: 'npx', why: 'to get the skills' }],
    settings.path,
  );

  const project = await projectFolder(context);
  const chosen =
    given.length > 0 ? given : await askSkills(input.usage, context);

  const edited =
    input.values['force'] === true
      ? new Map<SkillSource, string[]>()
      : await editedSkills(chosen, project, context.env);
  const editedNames = chosen.flatMap((source) => edited.get(source) ?? []);
  const canReplace =
    editedNames.length > 0 &&
    settings.interactive &&
    (await shouldReplace(editedNames, input.usage, context));

  for (const source of chosen) {
    output.step(`Adding the skills of ${source}`);
    await installSkills(
      source,
      project,
      context.env,
      canReplace ? [] : edited.get(source),
    );
  }

  output.done(`The project has the skills of ${chosen.join(', ')}`);

  if (!canReplace && editedNames.length > 0) {
    if (!settings.interactive) {
      throw new Problem({
        what: `These skills stay as they are: ${editedNames.join(', ')}.`,
        why: 'Somebody edited them after they were added.',
        next: 'To replace them, run the command again with --force.',
      });
    }

    output.warn(`these skills stay as they are: ${editedNames.join(', ')}`);
  }

  return EXIT.ok;
}

/**
 * Asks before the command replaces skills that somebody edited.
 * @param names - The names of the edited skills.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns True when the person wants to lose the changes.
 */
async function shouldReplace(
  names: readonly string[],
  usage: string,
  context: CommandContext,
): Promise<boolean> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });

  try {
    return await prompter.confirm({
      message: `Somebody edited these skills: ${names.join(', ')}. Replace them, and lose the changes?`,
      option: '--force',
      default: false,
    });
  } finally {
    prompter.close();
  }
}

/**
 * Shows the tools with skills, and asks which ones to add.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns The tools that the person chose.
 */
async function askSkills(
  usage: string,
  context: CommandContext,
): Promise<SkillSource[]> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });
  const lines = SKILLS.map((name, index) => `  ${index + 1}. ${name}\n`);

  context.stderr.write(lines.join(''));

  try {
    const answer = await prompter.text({
      message: 'Skills to add, by number or name, with spaces between them',
      option: '[names...]',
    });

    return parseSkills(answer, usage);
  } finally {
    prompter.close();
  }
}

/**
 * Asks where to install the plugin.
 * @param usage - The usage of the command, for its errors.
 * @param context - The streams and the settings.
 * @returns The answer, or `project` when nobody can answer.
 */
async function askScope(
  usage: string,
  context: CommandContext,
): Promise<Scope> {
  const prompter = createPrompter({
    input: context.stdin,
    output: context.stderr,
    interactive: context.settings.interactive,
    yes: false,
    usage,
  });

  try {
    return await prompter.choose({
      message:
        'Where to install the plugin: in this project, for everyone who works on it (recommended), or for you, in all your projects',
      option: '--scope',
      choices: SCOPES,
      default: 'project',
    });
  } finally {
    prompter.close();
  }
}

/**
 * Adds or updates the standards of rede.
 * @param names - What the person typed after `standards`.
 * @param input - The options of the command.
 * @param context - The folder, the output and the settings.
 * @returns The exit code.
 */
async function addStandardsPart(
  names: readonly string[],
  input: CommandInput,
  context: CommandContext,
): Promise<number> {
  const { values, usage } = input;

  refuseOptions('standards', ['scope'], input);
  const kinds = Array.isArray(values['for']) ? values['for'].map(String) : [];
  const shouldAsk = names.length === 0 && kinds.length === 0;

  if (shouldAsk && !context.settings.interactive) {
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
  const chosen = shouldAsk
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
}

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
