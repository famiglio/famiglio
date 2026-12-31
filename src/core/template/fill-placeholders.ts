/**
 * @file Puts the values of a project in the text of a template.
 */

import type { TemplateValues } from './template-values.ts';
import { tomlText } from './toml-text.ts';

/**
 * Puts the values in the text of one file. Other braces, such as the
 * expressions of GitHub Actions, stay as they are.
 * @param file - The path of the file, to escape the values in JSON and TOML.
 * @param text - The text of the template.
 * @param values - The values of the project.
 * @returns The text for the project.
 */
export function fillPlaceholders(
  file: string,
  text: string,
  values: TemplateValues,
): string {
  // In a TOML file, the quotes around a value depend on what it has inside. In a
  // JSON file, a quote in a value would break the file: escape it there.
  return file.endsWith('.toml')
    ? text.replaceAll(
        /'\{\{(name|description|owner|author|year)\}\}'/g,
        (_, key: keyof TemplateValues) => tomlText(values[key]),
      )
    : text.replaceAll(
        /\{\{(name|description|owner|author|year)\}\}/g,
        (_, key: keyof TemplateValues) =>
          file.endsWith('.json')
            ? JSON.stringify(values[key]).slice(1, -1)
            : values[key],
      );
}
