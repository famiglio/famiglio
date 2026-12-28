/**
 * @file Vitest configuration for this project.
 * @see {@link https://vitest.dev/config/ | Vitest documentation}
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Only the tests of this project: the agent skills can bring their own.
    include: ['{scripts,src}/**/*.test.ts'],
  },
});
