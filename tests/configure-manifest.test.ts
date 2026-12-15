/**
 * @file Unit tests for `package.json` and `pnpm-workspace.yaml` manifest helpers.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  ensurePackageScripts,
  ensurePnpmWorkspaceAllowBuilds,
  ensurePnpmWorkspaceHoistPatterns,
  hasDeclaredDependency,
  readDeclaredDependencies,
  readInstalledPackagePeerDependency,
} from '../src/configure/manifest-utils.js';

const tempDirs: string[] = [];

/**
 * Creates a fresh temporary directory registered for automatic cleanup.
 * @returns Absolute path to the created temporary directory.
 */
function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'famiglio-manifest-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir !== undefined) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('package.json dependency & peer helpers', () => {
  it('reads declared dependencies and devDependencies safely', () => {
    const emptyRoot = createTempDir();
    expect(readDeclaredDependencies(emptyRoot).size).toBe(0);
    expect(hasDeclaredDependency(emptyRoot, 'typescript')).toBe(false);

    const repoRoot = createTempDir();
    fs.writeFileSync(
      path.join(repoRoot, 'package.json'),
      JSON.stringify({
        name: 'demo',
        dependencies: { chalk: '^6.0.1' },
        devDependencies: {
          '@typescript/native': 'npm:typescript@7.1.0-beta',
          typescript: 'npm:@typescript/typescript6@^6.0.2',
        },
      }),
    );

    const declared = readDeclaredDependencies(repoRoot);
    expect(declared.get('chalk')).toBe('^6.0.1');
    expect(declared.get('@typescript/native')).toBe(
      'npm:typescript@7.1.0-beta',
    );
    expect(hasDeclaredDependency(repoRoot, 'typescript')).toBe(true);
    expect(hasDeclaredDependency(repoRoot, 'eslint')).toBe(false);
  });

  it('reads peerDependencies from an installed package in node_modules', () => {
    const repoRoot = createTempDir();
    const pkgDir = path.join(
      repoRoot,
      'node_modules',
      '@famiglio',
      'prettier-config',
    );
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({
        name: '@famiglio/prettier-config',
        peerDependencies: {
          prettier: '3.10.2',
          'prettier-plugin-tailwindcss': '^0.8.1',
        },
      }),
    );

    expect(
      readInstalledPackagePeerDependency(
        repoRoot,
        '@famiglio/prettier-config',
        'prettier',
      ),
    ).toBe('3.10.2');
    expect(
      readInstalledPackagePeerDependency(
        repoRoot,
        '@famiglio/prettier-config',
        'prettier-plugin-tailwindcss',
      ),
    ).toBe('^0.8.1');
    expect(
      readInstalledPackagePeerDependency(
        repoRoot,
        '@famiglio/prettier-config',
        'missing-peer',
      ),
    ).toBeUndefined();
  });

  it('adds missing package.json scripts idempotently without overwriting existing scripts', () => {
    const repoRoot = createTempDir();
    fs.writeFileSync(
      path.join(repoRoot, 'package.json'),
      `${JSON.stringify({ name: 'demo', scripts: { commit: 'custom-commit' } }, null, 2)}\n`,
    );

    const addedFirst = ensurePackageScripts(repoRoot, {
      commit: 'czg',
      prepare: 'lefthook install',
    });
    expect(addedFirst).toEqual(['prepare']);

    const parsed = JSON.parse(
      fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string> };
    expect(parsed.scripts).toEqual({
      commit: 'custom-commit',
      prepare: 'lefthook install',
    });

    const addedSecond = ensurePackageScripts(repoRoot, {
      prepare: 'lefthook install',
    });
    expect(addedSecond).toEqual([]);
  });

  it('throws when package.json is missing or symlinked', () => {
    const emptyRoot = createTempDir();
    expect(() =>
      ensurePackageScripts(emptyRoot, { prepare: 'lefthook install' }),
    ).toThrow(/No package.json/u);

    const outside = createTempDir();
    const outsidePkg = path.join(outside, 'package.json');
    fs.writeFileSync(outsidePkg, '{"name":"outside"}\n');
    fs.symlinkSync(outsidePkg, path.join(emptyRoot, 'package.json'));

    expect(() =>
      ensurePackageScripts(emptyRoot, { prepare: 'lefthook install' }),
    ).toThrow(/symlink/u);
  });
});

describe('pnpm-workspace.yaml helpers', () => {
  it('creates publicHoistPattern when pnpm-workspace.yaml is missing and is idempotent', () => {
    const repoRoot = createTempDir();
    const patterns = ['*prettier-plugin-*', '@prettier/plugin-*'];

    expect(ensurePnpmWorkspaceHoistPatterns(repoRoot, patterns)).toEqual(
      patterns,
    );
    const created = fs.readFileSync(
      path.join(repoRoot, 'pnpm-workspace.yaml'),
      'utf8',
    );
    expect(created).toBe(
      "publicHoistPattern:\n  - '*prettier-plugin-*'\n  - '@prettier/plugin-*'\n",
    );

    expect(ensurePnpmWorkspaceHoistPatterns(repoRoot, patterns)).toEqual([]);
  });

  it('inserts missing patterns into an existing publicHoistPattern section while preserving other sections', () => {
    const repoRoot = createTempDir();
    const workspacePath = path.join(repoRoot, 'pnpm-workspace.yaml');
    fs.writeFileSync(
      workspacePath,
      [
        'packages:',
        "  - 'packages/*'",
        '',
        'publicHoistPattern:',
        "  - '*prettier-plugin-*'",
        '',
        'allowBuilds:',
        '  lefthook: true',
        '',
      ].join('\n'),
    );

    expect(
      ensurePnpmWorkspaceHoistPatterns(repoRoot, [
        '*prettier-plugin-*',
        '@prettier/plugin-*',
      ]),
    ).toEqual(['@prettier/plugin-*']);

    const updated = fs.readFileSync(workspacePath, 'utf8');
    expect(updated).toContain(
      "  - '*prettier-plugin-*'\n  - '@prettier/plugin-*'",
    );
    expect(updated).toContain('allowBuilds:\n  lefthook: true');
  });

  it('expands an inline publicHoistPattern array when adding missing patterns', () => {
    const repoRoot = createTempDir();
    const workspacePath = path.join(repoRoot, 'pnpm-workspace.yaml');
    fs.writeFileSync(
      workspacePath,
      "publicHoistPattern: ['*prettier-plugin-*']\n",
    );

    expect(
      ensurePnpmWorkspaceHoistPatterns(repoRoot, [
        '*prettier-plugin-*',
        '@prettier/plugin-*',
      ]),
    ).toEqual(['@prettier/plugin-*']);
    expect(fs.readFileSync(workspacePath, 'utf8')).toBe(
      "publicHoistPattern:\n  - '*prettier-plugin-*'\n  - '@prettier/plugin-*'\n",
    );
  });

  it('adds missing allowBuilds entries without overriding existing user decisions (DP-3)', () => {
    const repoRoot = createTempDir();
    const workspacePath = path.join(repoRoot, 'pnpm-workspace.yaml');
    fs.writeFileSync(
      workspacePath,
      'allowBuilds:\n  esbuild: false\n  lefthook: false\n',
    );

    expect(
      ensurePnpmWorkspaceAllowBuilds(repoRoot, {
        lefthook: true,
        '@swc/core': true,
      }),
    ).toEqual(['@swc/core']);

    const updated = fs.readFileSync(workspacePath, 'utf8');
    expect(updated).toContain('  lefthook: false');
    expect(updated).toContain("  '@swc/core': true");
    expect(
      ensurePnpmWorkspaceAllowBuilds(repoRoot, { '@swc/core': true }),
    ).toEqual([]);
  });

  it('appends allowBuilds section when absent in pnpm-workspace.yaml', () => {
    const repoRoot = createTempDir();
    const workspacePath = path.join(repoRoot, 'pnpm-workspace.yaml');
    fs.writeFileSync(workspacePath, "packages:\n  - 'apps/*'\n");

    expect(
      ensurePnpmWorkspaceAllowBuilds(repoRoot, { lefthook: true }),
    ).toEqual(['lefthook']);
    expect(fs.readFileSync(workspacePath, 'utf8')).toBe(
      "packages:\n  - 'apps/*'\n\nallowBuilds:\n  lefthook: true\n",
    );
  });
});
