/**
 * @file Tests of the placeholders, of the files that a template writes, and of
 *   their record.
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { check, getFileInfo, resolveConfig } from 'prettier';

import { TEMPLATES } from '../../src/commands/create/templates.ts';
import { checkPlaces } from '../../src/core/template/check-places.ts';
import { fillPlaceholders } from '../../src/core/template/fill-placeholders.ts';
import { fillPlaces } from '../../src/core/template/fill-places.ts';
import { mergePackage } from '../../src/core/template/merge-package.ts';
import { readPlaces } from '../../src/core/template/read-places.ts';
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

/**
 * Reads a file of a new project.
 * @param folder - The folder of the project.
 * @param file - The path of the file, inside the project.
 * @returns Its text.
 */
async function readIn(folder: string, file: string): Promise<string> {
  return readFile(path.join(folder, file), 'utf8');
}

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

  it.each([
    ['A moon.', `'A moon.'`],
    ['A "full" moon.', `'A "full" moon.'`],
    [String.raw`C:\moon`, String.raw`'C:\moon'`],
    [`Luna's "moon"`, String.raw`"Luna's \"moon\""`],
    ['A\tmoon', String.raw`"A\tmoon"`],
    [`A${String.fromCodePoint(0x7f)}`, String.raw`"A\u007F"`],
  ])('writes %j in TOML with quotes that can have it', (description, text) => {
    expect(
      fillPlaceholders('a.toml', `d = '{{description}}'`, {
        ...VALUES,
        description,
      }),
    ).toBe(`d = ${text}`);
  });

  it('keeps the expressions of other tools', () => {
    const text = `\${{ github.workflow }} {{depName}}`;

    expect(fillPlaceholders('a.yml', text, VALUES)).toBe(text);
  });
});

describe('fillPlaces', () => {
  const places = new Map([
    ['row', '| b | $& |'],
    ['tools', ' And uv.'],
    ['empty', ''],
  ]);

  it.each([
    [
      'inside a line',
      'Install Git.{{place:tools}}\n',
      'Install Git. And uv.\n',
    ],
    [
      'in a table',
      '| a |\n|   | {{place:row}} | |\n| c |\n',
      '| a |\n| b | $& |\n| c |\n',
    ],
    ['in a comment of YAML', 'a: 1\n  # {{place:row}}\n', 'a: 1\n| b | $& |\n'],
  ])('puts the text in a place %s', (_case, source, expected) => {
    expect(fillPlaces(source, places)).toBe(expected);
  });

  it.each(['empty', 'unknown'])(
    'leaves nothing in a place whose text is %s',
    (name) => {
      const place = `{{place:${name}}}`;

      expect(fillPlaces(`a\n  ${place}\nb${place}\n`, places)).toBe('a\nb\n');
    },
  );
});

describe('checkPlaces', () => {
  it('accepts a text that has a place in one of the files', () => {
    expect(() => {
      checkPlaces(['a', 'b {{place:row}}'], new Map([['row', 'x']]));
    }).not.toThrow();
  });

  it('refuses a text whose place does not exist', () => {
    expect(() => {
      checkPlaces(['{{place:row}}'], new Map([['rows', 'x']]));
    }).toThrow('a text for "rows", but no file has {{place:rows}}');
  });
});

describe('readPlaces', () => {
  it('has no texts without the file', async () => {
    expect(await readPlaces(await temporaryFolder())).toEqual(new Map());
  });

  it.each([
    ['[]', 'is not an object'],
    ['{"row":1}', '"row" is not a text'],
  ])('refuses %s', async (text, message) => {
    const folder = await temporaryFolder();

    await writeFile(path.join(folder, '_places.json'), text);
    await expect(readPlaces(folder)).rejects.toThrow(message);
  });
});

describe('mergePackage', () => {
  it('adds to the groups in order, and replaces the other fields', () => {
    const base = '{"name":"moon","scripts":{"a":"1","c":"1"},"files":["x"]}';
    const addition = '{"scripts":{"b":"2","c":"2"},"files":["y"],"bin":"z"}';

    expect(mergePackage(base, addition)).toBe(
      `${JSON.stringify(
        {
          name: 'moon',
          scripts: { a: '1', b: '2', c: '2' },
          files: ['y'],
          bin: 'z',
        },
        undefined,
        2,
      )}\n`,
    );
  });

  it('puts a new field where the template has it', () => {
    const base = '{"name":"moon","devDependencies":{},"engines":{}}';
    const addition = '{"dependencies":{},"devDependencies":{},"bin":"z"}';

    const merged = JSON.parse(mergePackage(base, addition)) as object;

    expect(Object.keys(merged)).toEqual([
      'name',
      'dependencies',
      'devDependencies',
      'engines',
      'bin',
    ]);
  });

  it.each([
    ['[]', '{}'],
    ['{}', 'null'],
  ])('refuses %s with %s', (base, addition) => {
    expect(() => mergePackage(base, addition)).toThrow('is not an object');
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

  it('writes node on top of base', async () => {
    const target = await temporaryFolder();
    const files = await writeTemplate('node', target, VALUES);
    const read = async (file: string): Promise<string> =>
      readFile(path.join(target, file), 'utf8');

    // The files of both, each one once.
    expect(files).toEqual(
      expect.arrayContaining(['.gitignore', 'lefthook.yml', 'src/greet.ts']),
    );
    expect(new Set(files).size).toBe(files.length);

    // The texts of node win, and package.json has both.
    expect(await read('AGENTS.md')).toContain('Run the tests: `pnpm test`');
    expect(JSON.parse(await read('package.json'))).toMatchObject({
      name: 'moon',
      description: 'A "full" moon.',
      scripts: {
        lint: 'pnpm run .cmd:eslint .',
        test: 'pnpm run .cmd:vitest run',
      },
      devDependencies: {
        eslint: expect.any(String) as string,
        vitest: expect.any(String) as string,
      },
    });
    expect(JSON.parse(await read(RECORD_FILE))).toMatchObject({
      template: 'node',
    });
  });

  it('writes python on top of base, with its checks in the shared files', async () => {
    const target = await temporaryFolder();
    const files = await writeTemplate('python', target, VALUES);

    expect(files).toEqual(
      expect.arrayContaining([
        '.python-version',
        'pyproject.toml',
        'src/greet.py',
        'tests/test_greet.py',
      ]),
    );
    expect(await readIn(target, 'pyproject.toml')).toContain(
      `description = 'A "full" moon.'`,
    );
    expect(await readIn(target, '.gitignore')).toContain('\n.venv/\n');
    expect(await readIn(target, 'lefthook.yml')).toContain('ruff format');

    // CI needs uv before the first check.
    const workflow = await readIn(
      target,
      '.github/workflows/check-code-quality.yml',
    );

    expect(workflow.indexOf('astral-sh/setup-uv@')).toBeGreaterThan(0);
    expect(workflow.indexOf('astral-sh/setup-uv@')).toBeLessThan(
      workflow.indexOf('run: pnpm lint'),
    );
  });

  it('gives one version of each shared dependency to the monorepo', async () => {
    const target = await temporaryFolder();
    const others = await temporaryFolder();

    await writeTemplate('monorepo', target, VALUES);
    await writeTemplate('node', others, VALUES);

    const root = await readIn(target, 'package.json');
    const workspace = await readIn(target, 'pnpm-workspace.yaml');
    const node = JSON.parse(await readIn(others, 'package.json')) as {
      devDependencies: Record<string, string>;
    };

    // The catalog repeats the versions of the other templates: keep them equal.
    for (const name of ['typescript', 'vitest']) {
      expect(workspace).toContain(
        `\n  ${name}: ${String(node.devDependencies[name])}\n`,
      );
      expect(
        JSON.parse(await readIn(target, 'packages/greeting/package.json')),
      ).toMatchObject({
        name: '@moon/greeting',
        devDependencies: { [name]: 'catalog:' },
      });
    }

    expect(JSON.parse(root)).toMatchObject({
      name: 'moon',
      devDependencies: { typescript: 'catalog:' },
    });
    expect(workspace).toContain('\nallowBuilds:\n');
  });

  it('writes nextjs-monorepo on top of monorepo', async () => {
    const target = await temporaryFolder();
    const others = await temporaryFolder();
    const files = await writeTemplate('nextjs-monorepo', target, VALUES);

    await writeTemplate('nextjs', others, VALUES);

    // The files of the three layers, each one once.
    expect(files).toEqual(
      expect.arrayContaining([
        'lefthook.yml',
        'turbo.jsonc',
        'packages/greeting/src/greet.ts',
        'apps/web/src/app/page.tsx',
      ]),
    );
    expect(new Set(files).size).toBe(files.length);

    // The scripts of the three layers, and the text of the last one.
    expect(JSON.parse(await readIn(target, 'package.json'))).toMatchObject({
      scripts: {
        lint: 'pnpm run .cmd:eslint .',
        test: 'pnpm run .cmd:turbo test',
        build: 'pnpm run .cmd:turbo build',
      },
    });
    expect(await readIn(target, 'apps/README.md')).not.toContain('no app yet');

    // The app repeats the versions of the nextjs template: keep them equal.
    const nextjs = JSON.parse(await readIn(others, 'package.json')) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };

    expect(
      JSON.parse(await readIn(target, 'apps/web/package.json')),
    ).toMatchObject({
      name: '@moon/web',
      dependencies: { ...nextjs.dependencies, '@moon/greeting': 'workspace:*' },
      devDependencies: {
        '@types/react': nextjs.devDependencies['@types/react'],
        '@types/react-dom': nextjs.devDependencies['@types/react-dom'],
        typescript: 'catalog:',
        vitest: 'catalog:',
      },
    });
  });

  it.each(TEMPLATES)(
    'writes the files of %s without places, in the format of Prettier',
    async (template) => {
      const target = await temporaryFolder();
      const files = await writeTemplate(template, target, VALUES);
      // This repository has the same rules, which depend on the path.
      const root = path.join(import.meta.dirname, '../..');

      expect(files).not.toContain('_places.json');

      for (const file of files) {
        const text = await readFile(path.join(target, file), 'utf8');
        const { inferredParser } = await getFileInfo(file);

        expect(text, file).not.toContain('{{place:');

        // A file that Prettier does not know, such as LICENSE.
        if (inferredParser === null) {
          continue;
        }

        const config = await resolveConfig(path.join(root, file));

        expect(await check(text, { ...config, filepath: file }), file).toBe(
          true,
        );
      }
    },
  );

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
