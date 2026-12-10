/**
 * @file End-to-end tests for `famiglio configure` argument parsing, interactive
 * wizard flows, and the `git`, `editor`, and `renovate` tool runners.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  parseConfigureArgs,
  runConfigureCommand,
} from '../src/configure/command.js';
import {
  GITATTRIBUTES_TEMPLATE,
  RENOVATE_APP_URL,
  RENOVATE_CONFIG_TEMPLATE,
  RENOVATE_DASHBOARD_URL,
} from '../src/configure/templates.js';
import {
  EDITORCONFIG_PACKAGE,
  VSCODE_CONFIG_PACKAGE,
} from '../src/configure/tools/editor.js';
import type {
  ConfigurePromptAdapter,
  PackageInstaller,
  PackageManager,
} from '../src/configure/types.js';
import { createTheme } from '../src/theme.js';

const tempDirs: string[] = [];

/**
 * Creates a temporary git repository directory registered for automatic cleanup.
 * @returns Absolute path to the temporary repository root.
 */
function createTempRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'famiglio-cfg-cmd-'));
  fs.mkdirSync(path.join(dir, '.git'));
  tempDirs.push(dir);
  return dir;
}

/**
 * Creates a fake {@link PackageInstaller} that writes simulated `@famiglio/*`
 * package files into `{repoRoot}/node_modules` and records every call.
 * @returns The mock installer and recorded call list.
 */
function createMockInstaller(): {
  installer: PackageInstaller;
  calls: Array<{
    repoRoot: string;
    packageManager: PackageManager;
    packages: readonly string[];
  }>;
} {
  const calls: Array<{
    repoRoot: string;
    packageManager: PackageManager;
    packages: readonly string[];
  }> = [];

  const installer: PackageInstaller = {
    installDevDependencies: async (
      repoRoot: string,
      packageManager: PackageManager,
      packages: readonly string[],
    ): Promise<void> => {
      calls.push({ repoRoot, packageManager, packages });
      await Promise.resolve();

      if (packages.includes(EDITORCONFIG_PACKAGE)) {
        const dir = path.join(repoRoot, 'node_modules', EDITORCONFIG_PACKAGE);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
          path.join(dir, '.editorconfig'),
          'root = true\n[*]\nend_of_line = lf\n',
        );
      }

      if (!packages.includes(VSCODE_CONFIG_PACKAGE)) {
        return;
      }

      const dir = path.join(repoRoot, 'node_modules', VSCODE_CONFIG_PACKAGE);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'extensions.json'),
        '{"recommendations": ["esbenp.prettier-vscode"]}\n',
      );
      fs.writeFileSync(
        path.join(dir, 'settings.json'),
        '{"editor.formatOnSave": true}\n',
      );
    },
  };

  return { installer, calls };
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir !== undefined) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('parseConfigureArgs', () => {
  it('parses bare configure, help routes, and valid tool invocations', () => {
    expect(parseConfigureArgs([])).toEqual({
      ok: true,
      help: false,
      options: { force: false, toolOptions: {} },
    });
    expect(parseConfigureArgs(['--help'])).toEqual({ ok: true, help: true });
    expect(parseConfigureArgs(['editor', '-h'])).toEqual({
      ok: true,
      help: true,
      tool: 'editor',
    });
    expect(parseConfigureArgs(['git', '--force'])).toEqual({
      ok: true,
      help: false,
      options: { tool: 'git', force: true, toolOptions: {} },
    });
    expect(parseConfigureArgs(['editor', '--vscode'])).toEqual({
      ok: true,
      help: false,
      options: { tool: 'editor', force: false, toolOptions: { vscode: true } },
    });
    expect(parseConfigureArgs(['editor', '--no-vscode', '--force'])).toEqual({
      ok: true,
      help: false,
      options: { tool: 'editor', force: true, toolOptions: { vscode: false } },
    });
    expect(parseConfigureArgs(['renovate'])).toEqual({
      ok: true,
      help: false,
      options: { tool: 'renovate', force: false, toolOptions: {} },
    });
  });

  it('rejects unknown tools, extra targets, unknown flags, and misplaced --vscode', () => {
    expect(parseConfigureArgs(['unknown'])).toEqual({
      ok: false,
      message:
        'Unknown configure tool "unknown". Available tools: git, editor, renovate.',
    });
    expect(parseConfigureArgs(['git', 'editor']).ok).toBe(false);
    expect(parseConfigureArgs(['git', '--vscode']).ok).toBe(false);
    expect(parseConfigureArgs(['renovate', '--no-vscode']).ok).toBe(false);
    expect(parseConfigureArgs(['--vscode']).ok).toBe(false);
    expect(parseConfigureArgs(['--bogus']).ok).toBe(false);
    expect(parseConfigureArgs(['--preset=recommended'])).toEqual({
      ok: false,
      message:
        'Option --preset requires a specific tool name (for example, "famiglio configure <tool> --preset=<name>").',
    });
    expect(parseConfigureArgs(['git', '--preset='])).toEqual({
      ok: false,
      message: 'Option --preset requires a non-empty preset name.',
    });
    expect(parseConfigureArgs(['git', '--preset=recommended'])).toEqual({
      ok: false,
      message: 'Option --preset is not supported for "famiglio configure git".',
    });
  });
});

describe('runConfigureCommand', () => {
  it('configures git by writing .gitattributes', async () => {
    const repoRoot = createTempRepo();
    let stdout = '';
    let stderr = '';

    const exitCode = await runConfigureCommand(
      { tool: 'git', force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: (text) => {
          stdout += text;
        },
        stderr: (text) => {
          stderr += text;
        },
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(stderr).toBe('');
    expect(stdout).toContain('Configured: git');
    expect(stdout).toContain('.gitattributes');
    expect(fs.readFileSync(path.join(repoRoot, '.gitattributes'), 'utf8')).toBe(
      GITATTRIBUTES_TEMPLATE,
    );
  });

  it('skips existing files in non-interactive mode and overwrites with --force', async () => {
    const repoRoot = createTempRepo();
    const target = path.join(repoRoot, '.gitattributes');
    fs.writeFileSync(target, 'custom\n');

    let skippedOut = '';
    const skipCode = await runConfigureCommand(
      { tool: 'git', force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: (text) => {
          skippedOut += text;
        },
        stderr: vi.fn(),
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );

    expect(skipCode).toBe(0);
    expect(skippedOut).toContain('Skipped existing: .gitattributes');
    expect(fs.readFileSync(target, 'utf8')).toBe('custom\n');

    const forceCode = await runConfigureCommand(
      { tool: 'git', force: true, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: vi.fn(),
        stderr: vi.fn(),
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );

    expect(forceCode).toBe(0);
    expect(fs.readFileSync(target, 'utf8')).toBe(GITATTRIBUTES_TEMPLATE);
  });

  it('configures editor with @famiglio/editorconfig only when --no-vscode is set', async () => {
    const repoRoot = createTempRepo();
    fs.writeFileSync(
      path.join(repoRoot, 'package.json'),
      JSON.stringify({ name: 'demo', packageManager: 'pnpm@12.28.0' }),
    );
    const { installer, calls } = createMockInstaller();
    let stdout = '';

    const exitCode = await runConfigureCommand(
      { tool: 'editor', force: false, toolOptions: { vscode: false } },
      {
        cwd: repoRoot,
        stdout: (text) => {
          stdout += text;
        },
        stderr: vi.fn(),
        theme: createTheme(0),
        installer,
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(calls).toEqual([
      {
        repoRoot,
        packageManager: 'pnpm',
        packages: [EDITORCONFIG_PACKAGE],
      },
    ]);
    expect(fs.readFileSync(path.join(repoRoot, '.editorconfig'), 'utf8')).toBe(
      'root = true\n[*]\nend_of_line = lf\n',
    );
    expect(fs.existsSync(path.join(repoRoot, '.vscode/settings.json'))).toBe(
      false,
    );
    expect(stdout).toContain(EDITORCONFIG_PACKAGE);
  });

  it('configures editor and VS Code workspace files when --vscode is set', async () => {
    const repoRoot = createTempRepo();
    fs.writeFileSync(
      path.join(repoRoot, 'package.json'),
      JSON.stringify({ name: 'demo' }),
    );
    fs.writeFileSync(path.join(repoRoot, 'package-lock.json'), '{}');
    const { installer, calls } = createMockInstaller();
    let stdout = '';

    const exitCode = await runConfigureCommand(
      { tool: 'editor', force: false, toolOptions: { vscode: true } },
      {
        cwd: repoRoot,
        stdout: (text) => {
          stdout += text;
        },
        stderr: vi.fn(),
        theme: createTheme(0),
        installer,
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(calls).toEqual([
      {
        repoRoot,
        packageManager: 'npm',
        packages: [EDITORCONFIG_PACKAGE, VSCODE_CONFIG_PACKAGE],
      },
    ]);
    expect(fs.existsSync(path.join(repoRoot, '.editorconfig'))).toBe(true);
    expect(
      fs.readFileSync(path.join(repoRoot, '.vscode/extensions.json'), 'utf8'),
    ).toContain('prettier-vscode');
    expect(
      fs.readFileSync(path.join(repoRoot, '.vscode/settings.json'), 'utf8'),
    ).toContain('formatOnSave');
    expect(stdout).toContain('.vscode/extensions.json');
    expect(stdout).toContain('.vscode/settings.json');
  });

  it('prompts for VS Code in interactive editor mode and handles cancellation cleanly', async () => {
    const repoRoot = createTempRepo();
    fs.writeFileSync(path.join(repoRoot, 'package.json'), '{}');
    const { installer, calls } = createMockInstaller();
    let stdout = '';

    const promptAdapter: ConfigurePromptAdapter = {
      selectTools: vi.fn(),
      confirm: vi.fn().mockResolvedValue(undefined),
      select: vi.fn(),
    };

    const exitCode = await runConfigureCommand(
      { tool: 'editor', force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: (text) => {
          stdout += text;
        },
        stderr: vi.fn(),
        theme: createTheme(0),
        installer,
        promptAdapter,
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(calls).toHaveLength(0);
    expect(stdout).toContain('Configuration cancelled.');
  });

  it('returns exit code 1 when running editor in a repository without package.json', async () => {
    const repoRoot = createTempRepo();
    const { installer } = createMockInstaller();
    let stderr = '';

    const exitCode = await runConfigureCommand(
      { tool: 'editor', force: false, toolOptions: { vscode: false } },
      {
        cwd: repoRoot,
        stdout: vi.fn(),
        stderr: (text) => {
          stderr += text;
        },
        theme: createTheme(0),
        installer,
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(1);
    expect(stderr).toContain('No package.json');
  });

  it('configures renovate and prints GitHub App and dashboard onboarding links', async () => {
    const repoRoot = createTempRepo();
    let stdout = '';

    const exitCode = await runConfigureCommand(
      { tool: 'renovate', force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: (text) => {
          stdout += text;
        },
        stderr: vi.fn(),
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(
      fs.readFileSync(path.join(repoRoot, '.github/renovate.json5'), 'utf8'),
    ).toBe(RENOVATE_CONFIG_TEMPLATE);
    expect(stdout).toContain(RENOVATE_APP_URL);
    expect(stdout).toContain(RENOVATE_DASHBOARD_URL);
  });

  it('sets Renovate minimumReleaseAge strictly longer than pnpm-workspace.yaml delay (DP-7)', async () => {
    const repoRoot = createTempRepo();
    fs.writeFileSync(
      path.join(repoRoot, 'pnpm-workspace.yaml'),
      'minimumReleaseAge: 10080\n',
    );

    const exitCode = await runConfigureCommand(
      { tool: 'renovate', force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: vi.fn(),
        stderr: vi.fn(),
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(
      fs.readFileSync(path.join(repoRoot, '.github/renovate.json5'), 'utf8'),
    ).toContain("minimumReleaseAge: '9 days'");
  });

  it('refuses to write a duplicate Renovate config when competing configs exist (DP-9)', async () => {
    const repoRoot = createTempRepo();
    fs.writeFileSync(path.join(repoRoot, 'renovate.json'), '{}');
    let stderr = '';

    const exitCode = await runConfigureCommand(
      { tool: 'renovate', force: true, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: vi.fn(),
        stderr: (text) => {
          stderr += text;
        },
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(1);
    expect(stderr).toContain('renovate.json');
    expect(fs.existsSync(path.join(repoRoot, '.github/renovate.json5'))).toBe(
      false,
    );

    const pkgRepo = createTempRepo();
    fs.writeFileSync(
      path.join(pkgRepo, 'package.json'),
      JSON.stringify({ name: 'demo', renovate: { extends: [] } }),
    );
    let pkgStderr = '';
    const pkgExit = await runConfigureCommand(
      { tool: 'renovate', force: false, toolOptions: {} },
      {
        cwd: pkgRepo,
        stdout: vi.fn(),
        stderr: (text) => {
          pkgStderr += text;
        },
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );

    expect(pkgExit).toBe(1);
    expect(pkgStderr).toContain('package.json ("renovate")');
  });

  it('fails fast before installing when editor targets a Yarn PnP repository', async () => {
    const repoRoot = createTempRepo();
    fs.writeFileSync(
      path.join(repoRoot, 'package.json'),
      JSON.stringify({ name: 'pnp-demo', packageManager: 'yarn@4.5.0' }),
    );
    fs.writeFileSync(path.join(repoRoot, '.pnp.cjs'), '// pnp');
    const { installer, calls } = createMockInstaller();
    let stderr = '';

    const exitCode = await runConfigureCommand(
      { tool: 'editor', force: false, toolOptions: { vscode: false } },
      {
        cwd: repoRoot,
        stdout: vi.fn(),
        stderr: (text) => {
          stderr += text;
        },
        theme: createTheme(0),
        installer,
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(1);
    expect(calls).toHaveLength(0);
    expect(stderr).toContain("Plug'n'Play");
  });

  it('runs multiple tools selected from the interactive wizard', async () => {
    const repoRoot = createTempRepo();
    fs.writeFileSync(path.join(repoRoot, 'package.json'), '{}');
    const { installer } = createMockInstaller();
    let stdout = '';

    const promptAdapter: ConfigurePromptAdapter = {
      selectTools: vi.fn().mockResolvedValue(['git', 'editor', 'renovate']),
      confirm: vi.fn().mockResolvedValue(true),
      select: vi.fn(),
    };

    const exitCode = await runConfigureCommand(
      { force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: (text) => {
          stdout += text;
        },
        stderr: vi.fn(),
        theme: createTheme(0),
        installer,
        promptAdapter,
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(fs.existsSync(path.join(repoRoot, '.gitattributes'))).toBe(true);
    expect(fs.existsSync(path.join(repoRoot, '.editorconfig'))).toBe(true);
    expect(fs.existsSync(path.join(repoRoot, '.vscode/settings.json'))).toBe(
      true,
    );
    expect(fs.existsSync(path.join(repoRoot, '.github/renovate.json5'))).toBe(
      true,
    );
    expect(stdout).toContain('Configured: git, editor, renovate');
  });

  it('returns exit code 0 on interactive tool-picker cancellation and 1 when non-TTY without a tool', async () => {
    const repoRoot = createTempRepo();
    let cancelOut = '';
    const cancelCode = await runConfigureCommand(
      { force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: (text) => {
          cancelOut += text;
        },
        stderr: vi.fn(),
        theme: createTheme(0),
        promptAdapter: {
          selectTools: vi.fn().mockResolvedValue(undefined),
          confirm: vi.fn(),
          select: vi.fn(),
        },
        isInteractiveTty: false,
      },
    );
    expect(cancelCode).toBe(0);
    expect(cancelOut).toContain('no files were changed');

    let nonTtyErr = '';
    const nonTtyCode = await runConfigureCommand(
      { force: false, toolOptions: {} },
      {
        cwd: repoRoot,
        stdout: vi.fn(),
        stderr: (text) => {
          nonTtyErr += text;
        },
        theme: createTheme(0),
        isInteractiveTty: false,
      },
    );
    expect(nonTtyCode).toBe(1);
    expect(nonTtyErr).toContain('requires a TTY');
  });
});
