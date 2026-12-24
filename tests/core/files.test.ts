/**
 * @file Tests of the safe paths and of the state of a folder.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { Problem } from '../../src/core/errors/problem.ts';
import { folderState } from '../../src/core/files/folder-state.ts';
import { resolveInside } from '../../src/core/files/resolve-inside.ts';
import { temporaryFolder } from '../helpers.ts';

describe('resolveInside', () => {
  const root = path.resolve('/project');

  it.each(['docs/standards/a.md', 'a/../b', '..notes', '.'])(
    'accepts %s',
    (relative) => {
      expect(resolveInside(root, relative)).toBe(path.resolve(root, relative));
    },
  );

  it.each(['..', '../x', 'a/../../x', '/etc/passwd', 'a\0b'])(
    'refuses %s',
    (relative) => {
      expect(() => resolveInside(root, relative)).toThrow(Problem);
    },
  );
});

describe('folderState', () => {
  it('tells a missing path, an empty folder, a folder with files, and a file', async () => {
    const folder = await temporaryFolder();

    await mkdir(path.join(folder, 'empty'));
    await mkdir(path.join(folder, 'full'));
    await writeFile(path.join(folder, 'full', '.gitkeep'), '');
    await writeFile(path.join(folder, 'file'), '');

    await expect(folderState(path.join(folder, 'missing'))).resolves.toBe(
      'missing',
    );
    await expect(folderState(path.join(folder, 'empty'))).resolves.toBe(
      'empty',
    );
    await expect(folderState(path.join(folder, 'full'))).resolves.toBe(
      'has-files',
    );
    await expect(folderState(path.join(folder, 'file'))).resolves.toBe(
      'not-a-folder',
    );
  });
});
