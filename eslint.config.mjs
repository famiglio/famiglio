/**
 * @file ESLint flat configuration for this project.
 */

import { defineConfig } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

export default defineConfig([
  famiglio.configs.recommended,
  {
    // The adopted standards repeat their frontmatter title as the "#"
    // heading, and their copies must not be edited (AG-8), so the title must
    // not count as a second H1.
    files: ['docs/standards/**/*.md'],
    rules: {
      'markdown/no-multiple-h1': ['error', { frontmatterTitle: '' }],
    },
  },
]);
