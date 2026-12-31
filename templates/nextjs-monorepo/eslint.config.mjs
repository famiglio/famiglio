/**
 * @file ESLint configuration for this project.
 * @see {@link https://eslint.org/docs/latest/use/configure/ | ESLint documentation}
 */

import { defineConfig, globalIgnores } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

export default defineConfig([
  // Exact copies of the standards of famiglio/rede, except the *.local.md files.
  globalIgnores(['docs/standards/**/!(*.local).md']),
  famiglio.configs.nextjs,
  // The rules of Next.js look for the pages in the apps, and not in the root.
  { settings: { next: { rootDir: 'apps/*/' } } },
]);
