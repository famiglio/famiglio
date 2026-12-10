/**
 * @file Unit tests for the `famiglio configure` file-system, package manager,
 * and embedded template utilities.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  isValidPackageName,
  readInstalledPackageFile,
  resolveRepoFile,
  writeManagedFile,
} from '../src/configure/fs-utils.js';
import {
  assertNodeModulesLayoutSupported,
  assertPackageJsonExists,
  buildDevInstallArgs,
  detectPackageManager,
  isPnpmWorkspaceRoot,
  isValidPackageSpecifier,
  isYarnPnpRepository,
  resolvePackageManagerInvocation,
} from '../src/configure/package-manager.js';
import {
  GITATTRIBUTES_TEMPLATE,
  renderRenovateConfig,
  RENOVATE_APP_URL,
  RENOVATE_CONFIG_TEMPLATE,
  RENOVATE_DASHBOARD_URL,
} from '../src/configure/templates.js';
import type { ConfigureContext } from '../src/configure/types.js';
import { createTheme } from '../src/theme.js';

const tempDirs: string[] = [];

/**
 * Creates a fresh temporary directory registered for automatic cleanup.
 * @returns Absolute path to the created temporary directory.
 */
function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'famiglio-cfg-utils-'));
  tempDirs.push(dir);
  return dir;
}

/**
 * Creates a minimal {@link ConfigureContext} pointing at `repoRoot`.
 * @param repoRoot Temporary repository directory.
 * @param overrides Optional context overrides.
 * @returns A {@link ConfigureContext} for testing.
 */
function createTestContext(
  repoRoot: string,
  overrides: Partial<ConfigureContext> = {},
): ConfigureContext {
  return {
    repoRoot,
    cwd: repoRoot,
    packageManager: 'pnpm',
    force: false,
    canPrompt: false,
    useClackUi: false,
    theme: createTheme(0),
    promptAdapter: {
      selectTools: vi.fn(),
      confirm: vi.fn(),
      select: vi.fn(),
    },
    installer: {
      installDevDependencies: vi.fn(),
    },
    stdout: vi.fn(),
    stderr: vi.fn(),
    ...overrides,
  };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir !== undefined) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('isValidPackageName', () => {
  it('accepts valid scoped and unscoped npm package names', () => {
    expect(isValidPackageName('@famiglio/editorconfig')).toBe(true);
    expect(isValidPackageName('@famiglio/vscode-config')).toBe(true);
    expect(isValidPackageName('prettier')).toBe(true);
    expect(isValidPackageName('lodash.merge')).toBe(true);
  });

  it('rejects empty, oversized, uppercase, or traversal package names', () => {
    expect(isValidPackageName('')).toBe(false);
    expect(isValidPackageName('a'.repeat(215))).toBe(false);
    expect(isValidPackageName('../secret')).toBe(false);
    expect(isValidPackageName('@famiglio/../secret')).toBe(false);
    expect(isValidPackageName('@famiglio/a/b')).toBe(false);
    expect(isValidPackageName('UpperCase')).toBe(false);
    expect(isValidPackageName('.hidden')).toBe(false);
    expect(isValidPackageName('_private')).toBe(false);
  });
});

describe('resolveRepoFile', () => {
  it('resolves safe relative paths inside repoRoot', () => {
    const repoRoot = createTempDir();
    expect(resolveRepoFile(repoRoot, '.gitattributes')).toBe(
      path.join(repoRoot, '.gitattributes'),
    );
    expect(resolveRepoFile(repoRoot, '.github/renovate.json5')).toBe(
      path.join(repoRoot, '.github', 'renovate.json5'),
    );
  });

  it('rejects parent traversal, absolute paths, empty segments, and null bytes', () => {
    const repoRoot = createTempDir();
    expect(() => resolveRepoFile(repoRoot, '../outside.txt')).toThrow(
      /parent traversal/u,
    );
    expect(() => resolveRepoFile(repoRoot, '/etc/passwd')).toThrow(
      /safe relative path/u,
    );
    expect(() => resolveRepoFile(repoRoot, '')).toThrow(/safe relative path/u);
    expect(() => resolveRepoFile(repoRoot, 'a//b')).toThrow(/empty/u);
    expect(() => resolveRepoFile(repoRoot, 'bad\0file')).toThrow(
      /safe relative path/u,
    );
  });

  it('rejects symlinked directories and dangling leaf symlinks beneath repoRoot', async () => {
    const repoRoot = createTempDir();
    const outsideDir = createTempDir();
    fs.symlinkSync(outsideDir, path.join(repoRoot, 'escape'), 'dir');

    expect(() => resolveRepoFile(repoRoot, 'escape/config.json')).toThrow(
      /symlink/u,
    );

    const outsideTarget = path.join(outsideDir, 'created-outside.txt');
    fs.symlinkSync(outsideTarget, path.join(repoRoot, '.gitattributes'));

    expect(() => resolveRepoFile(repoRoot, '.gitattributes')).toThrow(
      /symlink/u,
    );

    const ctx = createTestContext(repoRoot, { force: true });
    await expect(
      writeManagedFile(ctx, '.gitattributes', 'content\n'),
    ).rejects.toThrow(/symlink/u);
    expect(fs.existsSync(outsideTarget)).toBe(false);
  });
});

describe('readInstalledPackageFile', () => {
  it('reads a file from node_modules including pnpm-style internal symlinks', () => {
    const repoRoot = createTempDir();
    const storeDir = path.join(
      repoRoot,
      'node_modules',
      '.pnpm',
      '@famiglio+editorconfig@4.0.0',
      'node_modules',
      '@famiglio',
      'editorconfig',
    );
    fs.mkdirSync(storeDir, { recursive: true });
    fs.writeFileSync(path.join(storeDir, '.editorconfig'), 'root = true\n');

    const linkParent = path.join(repoRoot, 'node_modules', '@famiglio');
    fs.mkdirSync(linkParent, { recursive: true });
    fs.symlinkSync(storeDir, path.join(linkParent, 'editorconfig'), 'dir');

    const content = readInstalledPackageFile(
      repoRoot,
      '@famiglio/editorconfig',
      '.editorconfig',
    );
    expect(content).toBe('root = true\n');
  });

  it('rejects files symlinked outside node_modules and invalid names', () => {
    const repoRoot = createTempDir();
    const outsideDir = createTempDir();
    const secretFile = path.join(outsideDir, 'secret.txt');
    fs.writeFileSync(secretFile, 'secret');

    const pkgDir = path.join(repoRoot, 'node_modules', 'demo');
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.symlinkSync(secretFile, path.join(pkgDir, 'leak.txt'));

    expect(() =>
      readInstalledPackageFile(repoRoot, 'demo', 'leak.txt'),
    ).toThrow(/resolves outside/u);
    expect(() =>
      readInstalledPackageFile(repoRoot, '../demo', 'leak.txt'),
    ).toThrow(/Invalid package name/u);
    expect(() =>
      readInstalledPackageFile(repoRoot, 'demo', '../secret.txt'),
    ).toThrow(/parent traversal/u);
  });

  it('throws a clear error when node_modules or the target file is missing', () => {
    const repoRoot = createTempDir();
    expect(() =>
      readInstalledPackageFile(
        repoRoot,
        '@famiglio/editorconfig',
        '.editorconfig',
      ),
    ).toThrow(/node_modules/u);

    fs.mkdirSync(path.join(repoRoot, 'node_modules'), { recursive: true });
    expect(() =>
      readInstalledPackageFile(
        repoRoot,
        '@famiglio/editorconfig',
        '.editorconfig',
      ),
    ).toThrow(/was not found/u);
  });
});

describe('writeManagedFile', () => {
  it('creates parent directories and writes new files', async () => {
    const repoRoot = createTempDir();
    const ctx = createTestContext(repoRoot);

    const status = await writeManagedFile(
      ctx,
      '.github/renovate.json5',
      '{}\n',
    );
    expect(status).toBe('written');
    expect(
      fs.readFileSync(path.join(repoRoot, '.github/renovate.json5'), 'utf8'),
    ).toBe('{}\n');
  });

  it('skips existing files in non-interactive mode unless --force is set', async () => {
    const repoRoot = createTempDir();
    const target = path.join(repoRoot, '.gitattributes');
    fs.writeFileSync(target, 'original\n');

    const skipCtx = createTestContext(repoRoot, {
      force: false,
      canPrompt: false,
    });
    expect(await writeManagedFile(skipCtx, '.gitattributes', 'updated\n')).toBe(
      'skipped',
    );
    expect(fs.readFileSync(target, 'utf8')).toBe('original\n');

    const forceCtx = createTestContext(repoRoot, {
      force: true,
      canPrompt: false,
    });
    expect(
      await writeManagedFile(forceCtx, '.gitattributes', 'updated\n'),
    ).toBe('written');
    expect(fs.readFileSync(target, 'utf8')).toBe('updated\n');
  });

  it('prompts for overwrite when interactive and respects yes, no, and cancel', async () => {
    const repoRoot = createTempDir();
    const target = path.join(repoRoot, '.gitattributes');
    fs.writeFileSync(target, 'original\n');

    const declineConfirm = vi.fn().mockResolvedValue(false);
    const declineCtx = createTestContext(repoRoot, {
      canPrompt: true,
      promptAdapter: {
        selectTools: vi.fn(),
        confirm: declineConfirm,
        select: vi.fn(),
      },
    });
    expect(
      await writeManagedFile(declineCtx, '.gitattributes', 'updated\n'),
    ).toBe('skipped');
    expect(declineConfirm).toHaveBeenCalledWith(
      'Overwrite existing .gitattributes?',
      false,
    );

    const cancelCtx = createTestContext(repoRoot, {
      canPrompt: true,
      promptAdapter: {
        selectTools: vi.fn(),
        confirm: vi.fn().mockResolvedValue(undefined),
        select: vi.fn(),
      },
    });
    expect(
      await writeManagedFile(cancelCtx, '.gitattributes', 'updated\n'),
    ).toBe('cancelled');

    const approveCtx = createTestContext(repoRoot, {
      canPrompt: true,
      promptAdapter: {
        selectTools: vi.fn(),
        confirm: vi.fn().mockResolvedValue(true),
        select: vi.fn(),
      },
    });
    expect(
      await writeManagedFile(approveCtx, '.gitattributes', 'updated\n'),
    ).toBe('written');
    expect(fs.readFileSync(target, 'utf8')).toBe('updated\n');
  });
});

describe('package-manager utilities', () => {
  it('detects package manager from package.json packageManager field first', () => {
    const repoRoot = createTempDir();
    fs.writeFileSync(
      path.join(repoRoot, 'package.json'),
      JSON.stringify({ packageManager: 'yarn@4.5.0' }),
    );
    fs.writeFileSync(path.join(repoRoot, 'pnpm-lock.yaml'), '');

    expect(detectPackageManager(repoRoot)).toBe('yarn');
  });

  it('falls back to lockfiles and defaults to pnpm', () => {
    const defaultRoot = createTempDir();
    expect(detectPackageManager(defaultRoot)).toBe('pnpm');

    const npmRoot = createTempDir();
    fs.writeFileSync(path.join(npmRoot, 'package.json'), '{ malformed json');
    fs.writeFileSync(path.join(npmRoot, 'package-lock.json'), '{}');
    expect(detectPackageManager(npmRoot)).toBe('npm');

    const bunRoot = createTempDir();
    fs.writeFileSync(path.join(bunRoot, 'bun.lock'), '');
    expect(detectPackageManager(bunRoot)).toBe('bun');

    const yarnRoot = createTempDir();
    fs.writeFileSync(path.join(yarnRoot, 'yarn.lock'), '');
    expect(detectPackageManager(yarnRoot)).toBe('yarn');
  });

  it('asserts package.json existence', () => {
    const repoRoot = createTempDir();
    expect(() => assertPackageJsonExists(repoRoot)).toThrow(/No package.json/u);

    fs.writeFileSync(path.join(repoRoot, 'package.json'), '{}');
    expect(() => {
      assertPackageJsonExists(repoRoot);
    }).not.toThrow();
  });

  it('validates package specifiers and builds devDependency install args', () => {
    expect(isValidPackageSpecifier('@famiglio/editorconfig')).toBe(true);
    expect(isValidPackageSpecifier('@famiglio/editorconfig@^4.0.0')).toBe(true);
    expect(isValidPackageSpecifier('prettier@3.10.2')).toBe(true);
    expect(
      isValidPackageSpecifier('@typescript/native@npm:typescript@7.1.0-beta'),
    ).toBe(true);
    expect(
      isValidPackageSpecifier('typescript@npm:@typescript/typescript6@^6.0.2'),
    ).toBe(true);
    expect(isValidPackageSpecifier('foo@npm:')).toBe(false);
    expect(isValidPackageSpecifier('foo@npm:npm:bar@1.0.0')).toBe(false);
    expect(isValidPackageSpecifier('foo@npm:bar;rm')).toBe(false);
    expect(isValidPackageSpecifier('--evil-flag')).toBe(false);
    expect(isValidPackageSpecifier('pkg; rm -rf /')).toBe(false);
    expect(isValidPackageSpecifier('pkg@')).toBe(false);

    expect(buildDevInstallArgs('pnpm', ['@famiglio/editorconfig'])).toEqual([
      'add',
      '-D',
      '@famiglio/editorconfig',
    ]);
    expect(
      buildDevInstallArgs('pnpm', ['@famiglio/editorconfig'], {
        isWorkspaceRoot: true,
      }),
    ).toEqual(['add', '-D', '-w', '@famiglio/editorconfig']);
    expect(buildDevInstallArgs('npm', ['@famiglio/editorconfig'])).toEqual([
      'install',
      '--save-dev',
      '@famiglio/editorconfig',
    ]);
    expect(buildDevInstallArgs('yarn', ['@famiglio/editorconfig'])).toEqual([
      'add',
      '--dev',
      '@famiglio/editorconfig',
    ]);
    expect(buildDevInstallArgs('bun', ['@famiglio/editorconfig'])).toEqual([
      'add',
      '-d',
      '@famiglio/editorconfig',
    ]);
    expect(() => buildDevInstallArgs('pnpm', [])).toThrow(/At least one/u);
    expect(() => buildDevInstallArgs('pnpm', ['--flag'])).toThrow(
      /Invalid package specifier/u,
    );
  });

  it('detects pnpm workspace roots with packages lists vs standalone pnpm-workspace.yaml', () => {
    const standalone = createTempDir();
    fs.writeFileSync(
      path.join(standalone, 'pnpm-workspace.yaml'),
      'allowBuilds:\n  lefthook: true\n',
    );
    expect(isPnpmWorkspaceRoot(standalone)).toBe(false);

    const monorepoBlock = createTempDir();
    fs.writeFileSync(
      path.join(monorepoBlock, 'pnpm-workspace.yaml'),
      "packages:\n  - 'apps/*'\n  - 'packages/*'\n",
    );
    expect(isPnpmWorkspaceRoot(monorepoBlock)).toBe(true);

    const monorepoInline = createTempDir();
    fs.writeFileSync(
      path.join(monorepoInline, 'pnpm-workspace.yaml'),
      "packages: ['packages/*']\n",
    );
    expect(isPnpmWorkspaceRoot(monorepoInline)).toBe(true);

    const emptyInline = createTempDir();
    fs.writeFileSync(
      path.join(emptyInline, 'pnpm-workspace.yaml'),
      'packages: []\n',
    );
    expect(isPnpmWorkspaceRoot(emptyInline)).toBe(false);
  });

  it('detects Yarn PnP repositories and fails fast before install', () => {
    const pnpRepo = createTempDir();
    fs.writeFileSync(path.join(pnpRepo, '.pnp.cjs'), '// pnp');
    expect(isYarnPnpRepository(pnpRepo)).toBe(true);
    expect(() => assertNodeModulesLayoutSupported(pnpRepo, 'yarn')).toThrow(
      /Plug'n'Play/u,
    );

    const yarnrcPnp = createTempDir();
    fs.writeFileSync(
      path.join(yarnrcPnp, '.yarnrc.yml'),
      'nodeLinker: pnp # default\n',
    );
    expect(isYarnPnpRepository(yarnrcPnp)).toBe(true);

    const nodeModulesYarn = createTempDir();
    fs.writeFileSync(
      path.join(nodeModulesYarn, '.yarnrc.yml'),
      'nodeLinker: node-modules\n',
    );
    expect(isYarnPnpRepository(nodeModulesYarn)).toBe(false);
    expect(() => {
      assertNodeModulesLayoutSupported(nodeModulesYarn, 'yarn');
    }).not.toThrow();
  });

  it('resolves POSIX commands directly and Windows .exe / .cmd / npm_execpath without shell', () => {
    expect(
      resolvePackageManagerInvocation('pnpm', ['add', '-D', 'pkg'], {
        platform: 'linux',
      }),
    ).toEqual({ command: 'pnpm', args: ['add', '-D', 'pkg'] });

    const binDir = createTempDir();
    const fakeNode = path.join(binDir, 'node.exe');
    const pnpmJs = path.join(binDir, 'node_modules', 'pnpm', 'bin', 'pnpm.cjs');
    fs.mkdirSync(path.dirname(pnpmJs), { recursive: true });
    fs.writeFileSync(pnpmJs, '// pnpm entry');

    expect(
      resolvePackageManagerInvocation('pnpm', ['add', '-D', 'pkg'], {
        platform: 'win32',
        execPath: fakeNode,
        npmExecPath: pnpmJs,
        pathEnv: '',
      }),
    ).toEqual({ command: fakeNode, args: [pnpmJs, 'add', '-D', 'pkg'] });

    const cmdShim = path.join(binDir, 'pnpm.cmd');
    fs.writeFileSync(
      cmdShim,
      '@ECHO off\r\n"%dp0%\\node.exe" "%dp0%\\node_modules\\pnpm\\bin\\pnpm.cjs" %*\r\n',
    );
    expect(
      resolvePackageManagerInvocation('pnpm', ['add', '-D', 'pkg'], {
        platform: 'win32',
        execPath: fakeNode,
        npmExecPath: '',
        pathEnv: binDir,
      }),
    ).toEqual({ command: fakeNode, args: [pnpmJs, 'add', '-D', 'pkg'] });

    const bunExe = path.join(binDir, 'bun.exe');
    fs.writeFileSync(bunExe, '');
    expect(
      resolvePackageManagerInvocation('bun', ['add', '-d', 'pkg'], {
        platform: 'win32',
        execPath: fakeNode,
        npmExecPath: '',
        pathEnv: binDir,
      }),
    ).toEqual({ command: bunExe, args: ['add', '-d', 'pkg'] });

    expect(() =>
      resolvePackageManagerInvocation('yarn', ['add', '--dev', 'pkg'], {
        platform: 'win32',
        execPath: fakeNode,
        npmExecPath: '',
        pathEnv: createTempDir(),
      }),
    ).toThrow(/without invoking a shell/u);
  });
});

describe('embedded templates', () => {
  it('keeps embedded templates in sync with the repository canonical configs and DP-11/DP-7', () => {
    const repoRoot = path.resolve(import.meta.dirname, '..');
    const repoGitattributes = fs.readFileSync(
      path.join(repoRoot, '.gitattributes'),
      'utf8',
    );
    const repoRenovate = fs.readFileSync(
      path.join(repoRoot, '.github/renovate.json5'),
      'utf8',
    );

    expect(GITATTRIBUTES_TEMPLATE.trimEnd()).toBe(repoGitattributes.trimEnd());
    expect(GITATTRIBUTES_TEMPLATE).toContain(
      'pnpm-lock.yaml linguist-generated=true',
    );
    expect(GITATTRIBUTES_TEMPLATE).not.toContain('pnpm-lock.yaml -diff');
    expect(GITATTRIBUTES_TEMPLATE).toContain(
      'bun.lockb binary linguist-generated=true',
    );
    expect(RENOVATE_CONFIG_TEMPLATE.trimEnd()).toBe(repoRenovate.trimEnd());
    expect(renderRenovateConfig(9)).toContain("minimumReleaseAge: '9 days'");
    expect(RENOVATE_APP_URL).toBe('https://github.com/apps/renovate');
    expect(RENOVATE_DASHBOARD_URL).toBe('https://developer.mend.io/');
  });
});
