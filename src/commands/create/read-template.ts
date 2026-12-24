/**
 * @file Reads the name of the template from the options.
 */

import type { OptionValues } from '../../core/args/option-values.ts';
import { UsageError } from '../../core/errors/usage-error.ts';
import { TEMPLATES } from './templates.ts';

/**
 * Reads the name of the template.
 * @param values - The values of the options.
 * @param usage - The usage of the command, for the error.
 * @returns The name of a template that exists.
 * @throws {UsageError} When there is no template with this name.
 */
export function readTemplate(values: OptionValues, usage: string): string {
  const name = values['template'] ?? 'base';
  const template = TEMPLATES.find((known) => known === name);

  if (template === undefined) {
    throw new UsageError(
      `"${String(name)}" is not a template. Use one of: ${TEMPLATES.join(', ')}.`,
      usage,
    );
  }

  return template;
}
