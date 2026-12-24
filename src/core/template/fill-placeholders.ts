/**
 * @file Puts the values of a project in the text of a template.
 */

import type { TemplateValues } from './template-values.ts';

/**
 * Puts the values in the text of one file. Other braces, such as the
 * expressions of GitHub Actions, stay as they are.
 * @param file - The path of the file, to escape the values in JSON.
 * @param text - The text of the template.
 * @param values - The values of the project.
 * @returns The text for the project.
 */
export function fillPlaceholders(
  file: string,
  text: string,
  values: TemplateValues,
): string {
  // In a JSON file, a quote in a value would break the file: escape it there.
  return text.replaceAll(
    /\{\{(name|description|owner|author|year)\}\}/g,
    (_, key: keyof TemplateValues) =>
      file.endsWith('.json')
        ? JSON.stringify(values[key]).slice(1, -1)
        : values[key],
  );
}
