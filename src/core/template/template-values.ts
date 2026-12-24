/**
 * @file The values of a project that go in the files of a template.
 */

/**
 * The values that take the place of the placeholders, such as `{{name}}`.
 */
export interface TemplateValues {
  /**
   * The name of the project.
   */
  name: string;
  /**
   * What the project is, in one line.
   */
  description: string;
  /**
   * The GitHub user or organization that owns the project.
   */
  owner: string;
  /**
   * The person in the license.
   */
  author: string;
  /**
   * The year in the license.
   */
  year: string;
}
