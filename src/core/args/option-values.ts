/**
 * @file The type of the values of the options.
 */

/**
 * The values of the options of one command, by name.
 */
export type OptionValues = Record<
  string,
  string | boolean | (string | boolean)[] | undefined
>;
