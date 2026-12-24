/**
 * @file ESLint configuration for this project.
 * @see {@link https://eslint.org/docs/latest/use/configure/ | ESLint documentation}
 */

import { defineConfig } from 'eslint/config';
import famiglio from '@famiglio/eslint-plugin';

export default defineConfig([famiglio.configs.recommended]);
