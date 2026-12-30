/**
 * @file Vitest configuration for this app.
 * @see {@link https://vitest.dev/config/ | Vitest documentation}
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The tsconfig.json of Next.js leaves the JSX as it is, and Vitest needs it
  // compiled.
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
