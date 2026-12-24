/**
 * @file Tests of the `famiglio` entry point.
 */

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));

describe('famiglio', () => {
  it('says that it has no commands yet, and exits with 1', () => {
    const result = spawnSync(process.execPath, [cli], { encoding: 'utf8' });

    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe('famiglio: there are no commands yet.\n');
  });
});
