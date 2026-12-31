/**
 * @file Writes a value as a text of TOML.
 */

/**
 * A quote, or a character that TOML allows only as an escape.
 */
const NEEDS_ESCAPES = /['\p{Cc}]/u;

/**
 * The control character that JSON does not escape, and TOML refuses.
 */
const DELETE = String.fromCodePoint(0x7f);

/**
 * Writes a value as a text of TOML, with its quotes. Prettier wants single
 * quotes, which have no escapes: use double quotes only for a value that cannot
 * be in them.
 * @param value - What the text says, such as the description of a project.
 * @returns The text, with the quotes around it.
 */
export function tomlText(value: string): string {
  return NEEDS_ESCAPES.test(value)
    ? // The escapes of JSON are valid in TOML, but JSON leaves this one out.
      JSON.stringify(value).replaceAll(DELETE, String.raw`\u007F`)
    : `'${value}'`;
}
