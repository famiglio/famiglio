/**
 * @file The configurations that `add config` knows, with their packages.
 */

import type { ConfigFile } from './config-file.ts';

/**
 * A configuration of spellbook.
 */
export interface Config {
  /**
   * The package that has the files.
   */
  package: string;
  /**
   * The other packages that it needs, as pnpm takes them.
   */
  needs: readonly string[];
  /**
   * The files that it writes.
   */
  files: readonly ConfigFile[];
  /**
   * The names of the files in the main folder that configure the same tool.
   */
  rivals?: RegExp;
}

/**
 * `typescript` alone installs 7, which `typescript-eslint` does not support.
 */
const TYPESCRIPT = 'typescript@6';

/**
 * The configurations, by the name that the person types.
 */
export const CONFIGS = {
  commitlint: {
    package: '@famiglio/commitlint-config',
    needs: ['@commitlint/cli'],
    files: [{ path: 'commitlint.config.mjs' }],
    rivals: /^(?:\.commitlintrc|commitlint\.config\.)/,
  },
  cspell: {
    package: '@famiglio/cspell-config',
    needs: ['cspell'],
    files: [
      { path: '.config/cspell.yaml' },
      { path: '.config/cspell/project-words.txt', isStarter: true },
    ],
    rivals: /^\.?cspell\./,
  },
  czg: {
    package: '@famiglio/cz-config',
    needs: ['czg'],
    files: [{ path: 'cz.config.mjs' }],
    rivals: /^(?:\.czrc|cz\.config\.)/,
  },
  editor: {
    package: '@famiglio/ide-config',
    needs: [],
    files: [
      { path: '.editorconfig' },
      { path: '.vscode/extensions.json', asset: 'vscode/extensions.json' },
      { path: '.vscode/settings.json', asset: 'vscode/settings.json' },
    ],
  },
  eslint: {
    package: '@famiglio/eslint-plugin',
    needs: ['eslint', 'prettier', TYPESCRIPT],
    files: [{ path: 'eslint.config.mjs' }],
    rivals: /^(?:\.eslintrc|eslint\.config\.)/,
  },
  git: {
    package: '@famiglio/git-config',
    needs: [],
    files: [{ path: '.gitattributes' }, { path: '.gitignore' }],
  },
  prettier: {
    package: '@famiglio/prettier-config',
    needs: ['prettier'],
    files: [{ path: 'prettier.config.mjs' }, { path: '.prettierignore' }],
    rivals: /^(?:\.prettierrc|prettier\.config\.)/,
  },
  typescript: {
    package: '@famiglio/typescript-config',
    needs: [TYPESCRIPT, '@types/node'],
    files: [
      { path: 'tsconfig.json' },
      { path: 'tests/tsconfig.json', onlyWith: 'tests' },
    ],
  },
} as const satisfies Record<string, Config>;

/**
 * The name of a configuration.
 */
export type ConfigName = keyof typeof CONFIGS;

/**
 * The names of the configurations, in the order of the list.
 */
export const CONFIG_NAMES = Object.keys(CONFIGS) as ConfigName[];
