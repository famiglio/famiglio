/**
 * @file Reads the version of famiglio.
 */

import { readFileSync } from 'node:fs';

/**
 * Reads the version of the package, from the `package.json` next to `src/`
 * or `dist/`.
 * @returns The version, such as `1.2.0`.
 */
export function readVersion(): string {
  const file = new URL('../package.json', import.meta.url);
  // The file is the package.json of famiglio, so it has a version.
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as {
    version: string;
  };

  return manifest.version;
}
