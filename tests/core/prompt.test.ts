/**
 * @file Tests of the questions: a person answers in a terminal, and without a
 *   terminal or with --yes nothing waits.
 */

import { describe, expect, it } from 'vitest';

import { Problem } from '../../src/core/errors/problem.ts';
import { UsageError } from '../../src/core/errors/usage-error.ts';
import { createPrompter } from '../../src/core/prompt/create-prompter.ts';
import type { PromptOptions } from '../../src/core/prompt/prompter.ts';
import { collector, input } from '../helpers.ts';

/**
 * Makes a prompter for the tests.
 * @param options - What to change from a terminal with no answers.
 * @returns The prompter, and the stream with the questions.
 */
function prompter(options: Partial<PromptOptions> & { lines?: string[] } = {}) {
  const output = collector(true);
  const ask = createPrompter({
    input: input(true, options.lines ?? []),
    output,
    interactive: options.interactive ?? true,
    yes: options.yes ?? false,
    usage: 'Usage: famiglio spell [options]\n',
  });

  return { ask, output };
}

describe('without a terminal', () => {
  it('takes the default, and asks nothing', async () => {
    const { ask, output } = prompter({ interactive: false });

    await expect(
      ask.text({
        message: 'Description',
        option: '--description',
        default: 'none',
      }),
    ).resolves.toBe('none');
    expect(output.text).toBe('');
  });

  it('fails with a usage error that names the option, when there is no default', async () => {
    const { ask } = prompter({ interactive: false });
    const answer = ask.choose({
      message: 'Template',
      option: '--template',
      choices: ['base', 'node'],
    });

    await expect(answer).rejects.toThrow(UsageError);
    await expect(answer).rejects.toThrow(
      '--template is missing: without a terminal, famiglio cannot ask for it.',
    );
  });
});

describe('with --yes', () => {
  it('takes the default in a terminal, and reads no answer', async () => {
    const { ask, output } = prompter({ yes: true, lines: ['n'] });

    await expect(
      ask.confirm({
        message: 'Create it on GitHub?',
        option: '--github',
        default: true,
      }),
    ).resolves.toBe(true);
    expect(output.text).toBe('');
  });

  it('says that --yes stops the question, when there is no default', async () => {
    const { ask } = prompter({ yes: true });

    await expect(
      ask.text({ message: 'Owner', option: '--owner' }),
    ).rejects.toThrow(
      '--owner is missing: with --yes, famiglio cannot ask for it.',
    );
  });
});

describe('in a terminal', () => {
  it('asks on the output, and gives back the answer without spaces', async () => {
    const { ask, output } = prompter({ lines: ['  a spell book  '] });

    await expect(
      ask.text({ message: 'Description', option: '--description' }),
    ).resolves.toBe('a spell book');
    expect(output.text).toBe('? Description: ');
  });

  it('takes the default for an empty answer', async () => {
    const { ask } = prompter({ lines: [''] });

    await expect(
      ask.text({ message: 'Owner', option: '--owner', default: 'famiglio' }),
    ).resolves.toBe('famiglio');
  });

  it('asks again after an empty answer, when there is no default', async () => {
    const { ask, output } = prompter({ lines: ['', 'luna'] });

    await expect(
      ask.text({ message: 'Owner', option: '--owner' }),
    ).resolves.toBe('luna');
    expect(output.text).toBe('? Owner: ? Owner: ');
  });

  it('reads yes and no, and asks again after another answer', async () => {
    const { ask } = prompter({ lines: ['maybe', 'YES', 'n'] });
    const question = { message: 'Install?', option: '--no-install' };

    await expect(ask.confirm(question)).resolves.toBe(true);
    await expect(ask.confirm(question)).resolves.toBe(false);
  });

  it('chooses by number or by name, and asks again after a wrong answer', async () => {
    const { ask, output } = prompter({ lines: ['2', '9', 'base'] });
    const question = {
      message: 'Template',
      option: '--template',
      choices: ['base', 'node'] as const,
      default: 'base' as const,
    };

    await expect(ask.choose(question)).resolves.toBe('node');
    await expect(ask.choose(question)).resolves.toBe('base');
    expect(output.text).toContain('  1. base (default)\n  2. node\n> ');
  });

  it('says what each choice is, and still takes its name', async () => {
    const { ask, output } = prompter({ lines: ['node'] });

    await expect(
      ask.choose({
        message: 'Template',
        option: '--template',
        choices: ['base', 'node'] as const,
        describe: (choice) => `the ${choice} one`,
        default: 'base',
      }),
    ).resolves.toBe('node');
    expect(output.text).toContain(
      '  1. base (default): the base one\n  2. node: the node one\n> ',
    );
  });

  it('fails with a problem when the input ends before the answer', async () => {
    const { ask } = prompter({ lines: [] });

    await expect(
      ask.text({ message: 'Owner', option: '--owner' }),
    ).rejects.toThrow(Problem);
  });
});
