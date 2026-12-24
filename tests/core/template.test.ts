/**
 * @file Tests of the placeholders, of the files that a template writes, and of
 *   their record.
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { fillPlaceholders } from '../../src/core/template/fill-placeholders.ts';
import { RECORD_FILE } from '../../src/core/template/record-file.ts';
import { writeTemplate } from '../../src/core/template/write-template.ts';
import { temporaryFolder } from '../helpers.ts';

const VALUES = {
  name: 'moon',
  description: 'A "full" moon.',
  owner: 'luna',
  author: 'Luna Rossi',
  year: '2026',
};

describe('fillPlaceholders', () => {
  it('puts the values in the text as they are', () => {
    expect(
      fillPlaceholders('README.md', '# {{name}}\n\n{{description}}', VALUES),
    ).toBe('# moon\n\nA "full" moon.');
  });

  it('escapes the values in JSON', () => {
    const text = fillPlaceholders('a.json', '{"d":"{{description}}"}', VALUES);

    expect(JSON.parse(text)).toEqual({ d: 'A "full" moon.' });
  });

  it('keeps the expressions of other tools', () => {
    const text = `\${{ github.workflow }} {{depName}}`;

    expect(fillPlaceholders('a.yml', text, VALUES)).toBe(text);
  });
});

describe('writeTemplate', () => {
  it('writes every file of base, without placeholders', async () => {
    const target = await temporaryFolder();
    const files = await writeTemplate('base', target, VALUES);

    expect(files).toEqual(
      expect.arrayContaining(['.gitignore', 'AGENTS.md', 'package.json']),
    );
    expect(files).not.toContain('_gitignore');

    for (const file of files) {
      const text = await readFile(path.join(target, file), 'utf8');

      expect(text, file).not.toMatch(
        /\{\{(name|description|owner|author|year)\}\}/,
      );
    }
  });

  it('writes the name, the owner and the author in the right files', async () => {
    const target = await temporaryFolder();

    await writeTemplate('base', target, VALUES);

    const read = async (file: string): Promise<string> =>
      readFile(path.join(target, file), 'utf8');

    expect(JSON.parse(await read('package.json'))).toMatchObject({
      name: 'moon',
      description: 'A "full" moon.',
    });
    expect(await read('LICENSE')).toContain('Copyright (c) 2026 Luna Rossi');
    expect(await read('SECURITY.md')).toContain(
      'https://github.com/luna/moon/security/advisories/new',
    );
  });

  it('includes the Git configuration from the folder that the package has', async () => {
    const target = await temporaryFolder();

    await writeTemplate('base', target, VALUES);

    const text = await readFile(path.join(target, 'package.json'), 'utf8');

    // Git ignores an include that does not exist, without an error.
    expect(text).toContain('@famiglio/git-config/assets/.gitconfig');
  });

  it('records the template, and the hash of each file', async () => {
    const target = await temporaryFolder();
    const files = await writeTemplate('base', target, VALUES);
    const record = JSON.parse(
      await readFile(path.join(target, RECORD_FILE), 'utf8'),
    ) as { version: number; template: string; files: Record<string, string> };

    expect(record.version).toBe(1);
    expect(record.template).toBe('base');
    expect(Object.keys(record.files)).toEqual(files);

    for (const [file, hash] of Object.entries(record.files)) {
      const text = await readFile(path.join(target, file));

      expect(createHash('sha256').update(text).digest('hex'), file).toBe(hash);
    }
  });

  it('never replaces a file that exists', async () => {
    const target = await temporaryFolder();

    await mkdir(path.join(target, '.github'));
    await writeFile(path.join(target, 'README.md'), 'mine');

    await expect(writeTemplate('base', target, VALUES)).rejects.toThrow(
      'EEXIST',
    );
    expect(await readFile(path.join(target, 'README.md'), 'utf8')).toBe('mine');
  });
});
