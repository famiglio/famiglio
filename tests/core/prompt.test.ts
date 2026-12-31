/**
 * @file Tests of the questions: a person answers in a terminal, and without a
 *   terminal or with --yes nothing waits.
 */

import { describe, expect, it } from 'vitest';

import { Problem } from '../../src/core/errors/problem.ts';
import { UsageError } from '../../src/core/errors/usage-error.ts';
import { createPrompter } from '../../src/core/prompt/create-prompter.ts';
import type { PromptOptions } from '../../src/core/prompt/prompter.ts';
import {
  collector,
  CTRL_C,
  DOWN,
  HIDE_CURSOR,
  input,
  type Keyboard,
  SHOW_CURSOR,
  UP,
} from '../helpers.ts';

/**
 * Makes a prompter for the tests.
 * @param options - What to change from a terminal with no answers.
 * @returns The prompter, the stream with the questions, and the keyboard.
 */
function prompter(
  options: Partial<PromptOptions> & { answers?: string[] } = {},
) {
  const output = collector(true);
  const keyboard: Keyboard = input(true, options.answers ?? []);
  const ask = createPrompter({
    input: keyboard,
    output,
    interactive: options.interactive ?? true,
    yes: options.yes ?? false,
    usage: 'Usage: famiglio spell [options]\n',
  });

  return { ask, output, keyboard };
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
    const { ask, output } = prompter({ yes: true, answers: ['n'] });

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
  const template = {
    message: 'Template',
    option: '--template',
    choices: ['base', 'node', 'python'] as const,
  };

  it('asks on the output, and gives back the answer without spaces', async () => {
    const { ask, output } = prompter({ answers: ['  a spell book  '] });

    await expect(
      ask.text({ message: 'Description', option: '--description' }),
    ).resolves.toBe('a spell book');
    expect(output.text).toContain('Description\n');
  });

  it.each(['', ' '.repeat(3)])(
    'shows the default, and takes it for the answer "%s"',
    async (answer) => {
      const { ask, output } = prompter({ answers: [answer] });

      await expect(
        ask.text({ message: 'Owner', option: '--owner', default: 'famiglio' }),
      ).resolves.toBe('famiglio');
      expect(output.text).toContain('Owner\n│  famiglio\n');
    },
  );

  it.each(['', ' '.repeat(3)])(
    'waits for a text after the answer "%s", when there is no default',
    async (answer) => {
      const { ask, output } = prompter({ answers: [`${answer}\rluna`] });

      await expect(
        ask.text({ message: 'Owner', option: '--owner' }),
      ).resolves.toBe(`${answer}luna`.trim());
      expect(output.text).toContain('Write an answer.');
    },
  );

  it.each([
    ['y', false, true],
    ['n', true, false],
    ['', true, true],
    ['', false, false],
    ['', undefined, false],
  ])(
    'asks yes or no, and with the key "%s" and the default %s answers %s',
    async (key, fallback, expected) => {
      const { ask } = prompter({ answers: [key] });

      await expect(
        ask.confirm({
          message: 'Install?',
          option: '--no-install',
          ...(fallback !== undefined && { default: fallback }),
        }),
      ).resolves.toBe(expected);
    },
  );

  it.each([
    ['Enter', '', 'node'],
    ['down', DOWN, 'python'],
    ['up', UP, 'base'],
    ['down and up', DOWN + UP, 'node'],
  ])(
    'starts from the default, and with %s chooses the right one',
    async (_name, keys, expected) => {
      const { ask, output } = prompter({ answers: [keys] });

      await expect(ask.choose({ ...template, default: 'node' })).resolves.toBe(
        expected,
      );
      expect(output.text).toContain('○ base\n│  ● node\n│  ○ python\n');
    },
  );

  it('starts from the first answer, when there is no default', async () => {
    const { ask } = prompter({ answers: [''] });

    await expect(ask.choose(template)).resolves.toBe('base');
  });

  it('says what every choice is, and gives back only its name', async () => {
    const { ask, output } = prompter({ answers: [DOWN] });

    await expect(
      ask.choose({ ...template, describe: (choice) => `the ${choice} one` }),
    ).resolves.toBe('node');
    expect(output.text).toContain(
      '● base: the base one\n│  ○ node: the node one\n',
    );
  });

  it('asks several questions, one after the other', async () => {
    const { ask } = prompter({ answers: [DOWN, 'luna', 'y'] });

    await expect(ask.choose(template)).resolves.toBe('node');
    await expect(
      ask.text({ message: 'Owner', option: '--owner' }),
    ).resolves.toBe('luna');
    await expect(
      ask.confirm({ message: 'Install?', option: '--no-install' }),
    ).resolves.toBe(true);
  });

  describe.each([
    ['Ctrl+C', [CTRL_C]],
    ['the end of the input', []],
  ])('with %s', (_name, answers) => {
    it.each(['text', 'confirm', 'choose'] as const)(
      'stops the question of %s with a problem, and gives back the terminal',
      async (kind) => {
        const { ask, output, keyboard } = prompter({ answers });

        await expect(ask[kind](template)).rejects.toThrow(Problem);
        expect(keyboard.isRaw).toBe(false);
        // The last thing about the cursor is to show it again.
        expect(output.text.lastIndexOf(SHOW_CURSOR)).toBeGreaterThan(
          output.text.lastIndexOf(HIDE_CURSOR),
        );
      },
    );
  });
});
