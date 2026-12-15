/**
 * @file ESLint flat configuration for this project.
 * @see {@link https://eslint.org/docs/latest/use/configure/ | ESLint config documentation}
 */

import { defineConfig, globalIgnores } from 'eslint/config';
import spellbook from '@famiglio/eslint-plugin';

export default defineConfig([
  globalIgnores([
    // Famiglio's Rede Standards except *.local.md files
    'docs/standards/**/!(*.local).md',
  ]),

  spellbook.configs.recommended,
]);
