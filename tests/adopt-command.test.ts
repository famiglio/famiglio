/**
 * @file Tests argument parsing, mutual exclusion, interactive prompting, and
 * end-to-end execution of `famiglio adopt standards`.
 */

import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  type AdoptPromptAdapter,
  parseAdoptStandardsArgs,
} from '../src/adopt-command.js';
import { type CliIo, runCli } from '../src/cli.js';
import type { FetchFn } from '../src/rede-client.js';

const tempDirs: string[] = [];

const MOCK_INDEX = `# Famiglio standards

## Index

### Workflow

| Standard | Prefix | Summary |
| --- | --- | --- |
| [Issue workflow](./issue-workflow.md) | IW | Track work in issues. |

### Repository

| Standard | Prefix | Summary |
| --- | --- | --- |
| [Naming](./naming.md) | NM | Predictable names. |

### Code

| Standard | Prefix | Summary |
| --- | --- | --- |
| [TypeScript](./typescript.md) | TS | Strict TypeScript. |

### Security and operations

| Standard | Prefix | Summary |
| --- | --- | --- |
| [Secrets](./secrets.md) | SC | Keep secrets out of Git. |

### Project types

| Standard | Prefix | Summary |
| --- | --- | --- |
| [Node.js projects](./node-projects.md) | NP | Pinned Node.js and pnpm. |
`;

const MOCK_STANDARDS: Readonly<Record<string, string>> = {
  'issue-workflow':
    '---\nid: issue-workflow\ntitle: Issue workflow\nsummary: Track work in issues.\n---\n\n## Requirements\n\n- **IW-1** (must) Read Git state first.\n',
  naming:
    '---\nid: naming\ntitle: Naming\nsummary: Predictable names.\n---\n\n## Requirements\n\n- **NM-1** (must) Use kebab-case.\n',
  typescript:
    '---\nid: typescript\ntitle: TypeScript\nsummary: Strict TypeScript.\n---\n\n## Requirements\n\n- **TS-1** (must) Keep strict settings.\n',
  secrets:
    '---\nid: secrets\ntitle: Secrets\nsummary: Keep secrets out of Git.\n---\n\n## Requirements\n\n- **SC-1** (must not) Commit secrets.\n',
  'node-projects':
    '---\nid: node-projects\ntitle: Node.js projects\nsummary: Pinned Node.js and pnpm.\n---\n\n## Requirements\n\n- **NP-1** (must) Pin Node.js and pnpm.\n',
};

/**
 * Creates a temporary workspace directory cleaned up after each test.
 * @returns Absolute path to the temporary directory.
 */
function createTempWorkspace(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'famiglio-cmd-test-'));
  tempDirs.push(dir);
  return dir;
}

/**
 * Creates captured stdout/stderr writers for testing CLI commands.
 * @returns IO callbacks and collected output readers.
 */
function createCapturedIo(): {
  io: CliIo;
  stdout: () => string;
  stderr: () => string;
} {
  const stdoutChunks: string[] = [];
  const stderrChunks: string[] = [];
  return {
    io: {
      stdout: (text: string): void => {
        stdoutChunks.push(text);
      },
      stderr: (text: string): void => {
        stderrChunks.push(text);
      },
    },
    stdout: (): string => stdoutChunks.join(''),
    stderr: (): string => stderrChunks.join(''),
  };
}

/**
 * Stubbed GitHub fetch implementation returning mock tags, catalog, and standards.
 * @param url Request URL.
 * @returns A synthetic Fetch Response.
 */
async function mockRedeFetch(url: string): Promise<Response> {
  if (url.includes('/repos/famiglio/rede/tags')) {
    return Response.json([{ name: 'v0.10.0' }], {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }
  if (url.endsWith('/v0.10.0/standards/README.md')) {
    return new Response(MOCK_INDEX, { status: 200 });
  }
  const match = /\/v0\.10\.0\/standards\/([a-z0-9-]+)\.md$/.exec(url);
  const id = match?.[1];
  const content = id === undefined ? undefined : MOCK_STANDARDS[id];
  return content === undefined
    ? new Response('Not Found', { status: 404, statusText: 'Not Found' })
    : new Response(content, { status: 200 });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir !== undefined) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('parseAdoptStandardsArgs', () => {
  it('defaults to interactive mode with no flags', () => {
    expect(parseAdoptStandardsArgs([])).toEqual({
      ok: true,
      help: false,
      options: { selection: { kind: 'interactive' } },
    });
  });

  it('parses --dir, --all, comma-separated --category, and combined shorthands', () => {
    expect(
      parseAdoptStandardsArgs(['--dir=./docs/standards', '--all']),
    ).toEqual({
      ok: true,
      help: false,
      options: {
        dir: './docs/standards',
        selection: { kind: 'all' },
      },
    });

    expect(
      parseAdoptStandardsArgs(['--category=workflow,code,workflow']),
    ).toEqual({
      ok: true,
      help: false,
      options: {
        selection: { kind: 'categories', categories: ['workflow', 'code'] },
      },
    });

    expect(
      parseAdoptStandardsArgs(['--workflow', '--security-operations']),
    ).toEqual({
      ok: true,
      help: false,
      options: {
        selection: {
          kind: 'categories',
          categories: ['workflow', 'security-operations'],
        },
      },
    });
  });

  it('rejects mixing mutually exclusive selection modes', () => {
    expect(parseAdoptStandardsArgs(['--all', '--workflow']).ok).toBe(false);
    expect(parseAdoptStandardsArgs(['--all', '--category=code']).ok).toBe(
      false,
    );
    expect(parseAdoptStandardsArgs(['--category=workflow', '--code']).ok).toBe(
      false,
    );
  });

  it('rejects unknown categories, empty category items, and empty --dir', () => {
    expect(parseAdoptStandardsArgs(['--category=invalid']).ok).toBe(false);
    expect(parseAdoptStandardsArgs(['--category=workflow,']).ok).toBe(false);
    expect(parseAdoptStandardsArgs(['--dir=   ']).ok).toBe(false);
  });

  it('recognizes -h and --help', () => {
    expect(parseAdoptStandardsArgs(['-h'])).toEqual({ ok: true, help: true });
    expect(parseAdoptStandardsArgs(['--help'])).toEqual({
      ok: true,
      help: true,
    });
  });
});

describe('famiglio adopt standards end-to-end', () => {
  it('adopts all standards into default {repoRoot}/docs/standards with --all', async () => {
    const cwd = createTempWorkspace();
    const captured = createCapturedIo();

    const exitCode = await runCli(['adopt', 'standards', '--all'], {
      io: captured.io,
      colorLevel: 0,
      cwd,
      redeFetch: { fetchFn: mockRedeFetch as FetchFn },
      isInteractiveTty: false,
    });

    expect(exitCode).toBe(0);
    expect(captured.stderr()).toBe('');
    expect(captured.stdout()).toContain(
      'Adopted 5 standard(s) from rede v0.10.0',
    );
    expect(
      existsSync(path.join(cwd, 'docs', 'standards', 'issue-workflow.md')),
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, 'docs', 'standards', 'node-projects.md')),
    ).toBe(true);
    expect(
      readFileSync(path.join(cwd, 'docs', 'standards', 'README.md'), 'utf8'),
    ).toContain('rede v0.10.0');
    expect(readFileSync(path.join(cwd, 'AGENTS.md'), 'utf8')).toContain(
      'famiglio:always:start',
    );
  });

  it('adopts selected categories with --category=workflow,code into custom --dir', async () => {
    const cwd = createTempWorkspace();
    const captured = createCapturedIo();

    const exitCode = await runCli(
      ['adopt', 'standards', '--dir=./custom/std', '--category=workflow,code'],
      {
        io: captured.io,
        colorLevel: 0,
        cwd,
        redeFetch: { fetchFn: mockRedeFetch as FetchFn },
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(
      existsSync(path.join(cwd, 'custom', 'std', 'issue-workflow.md')),
    ).toBe(true);
    expect(existsSync(path.join(cwd, 'custom', 'std', 'typescript.md'))).toBe(
      true,
    );
    expect(existsSync(path.join(cwd, 'custom', 'std', 'secrets.md'))).toBe(
      false,
    );
  });

  it('supports combined shorthand category flags (--repository --project-types)', async () => {
    const cwd = createTempWorkspace();
    const captured = createCapturedIo();

    const exitCode = await runCli(
      ['adopt', 'standards', '--repository', '--project-types'],
      {
        io: captured.io,
        colorLevel: 0,
        cwd,
        redeFetch: { fetchFn: mockRedeFetch as FetchFn },
        isInteractiveTty: false,
      },
    );

    expect(exitCode).toBe(0);
    expect(existsSync(path.join(cwd, 'docs', 'standards', 'naming.md'))).toBe(
      true,
    );
    expect(
      existsSync(path.join(cwd, 'docs', 'standards', 'node-projects.md')),
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, 'docs', 'standards', 'typescript.md')),
    ).toBe(false);
  });

  it('supports interactive prompt selection and user cancellation', async () => {
    const cwd = createTempWorkspace();
    const captured = createCapturedIo();
    const selectAdapter: AdoptPromptAdapter = {
      selectStandards: async (params) => {
        expect(params.tag).toBe('v0.10.0');
        expect(params.catalog).toHaveLength(5);
        return ['naming', 'secrets'];
      },
    };

    const adoptExit = await runCli(['adopt', 'standards'], {
      io: captured.io,
      colorLevel: 0,
      cwd,
      redeFetch: { fetchFn: mockRedeFetch as FetchFn },
      promptAdapter: selectAdapter,
    });

    expect(adoptExit).toBe(0);
    expect(existsSync(path.join(cwd, 'docs', 'standards', 'naming.md'))).toBe(
      true,
    );
    expect(existsSync(path.join(cwd, 'docs', 'standards', 'secrets.md'))).toBe(
      true,
    );

    const cancelCaptured = createCapturedIo();
    const cancelAdapter: AdoptPromptAdapter = {
      selectStandards: async (params) => {
        expect(params.installedIds).toEqual(['naming', 'secrets']);
        return;
      },
    };

    const cancelExit = await runCli(['adopt', 'standards'], {
      io: cancelCaptured.io,
      colorLevel: 0,
      cwd,
      redeFetch: { fetchFn: mockRedeFetch as FetchFn },
      promptAdapter: cancelAdapter,
    });

    expect(cancelExit).toBe(0);
    expect(cancelCaptured.stdout()).toContain('Adoption cancelled');
  });

  it('fails with exit code 1 when interactive mode runs without a TTY or --dir escapes repoRoot', async () => {
    const cwd = createTempWorkspace();

    const nonTty = createCapturedIo();
    const nonTtyExit = await runCli(['adopt', 'standards'], {
      io: nonTty.io,
      colorLevel: 0,
      cwd,
      redeFetch: { fetchFn: mockRedeFetch as FetchFn },
      isInteractiveTty: false,
    });
    expect(nonTtyExit).toBe(1);
    expect(nonTty.stderr()).toContain('requires a TTY');

    const traversal = createCapturedIo();
    const traversalExit = await runCli(
      ['adopt', 'standards', '--dir=../outside', '--all'],
      {
        io: traversal.io,
        colorLevel: 0,
        cwd,
        redeFetch: { fetchFn: mockRedeFetch as FetchFn },
        isInteractiveTty: false,
      },
    );
    expect(traversalExit).toBe(1);
    expect(traversal.stderr()).toContain('outside the repository root');
  });
});
