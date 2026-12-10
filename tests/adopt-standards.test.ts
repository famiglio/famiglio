/**
 * @file Tests path resolution, link rewriting, and standards adoption file updates.
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  applyAdoptedStandards,
  extractAdoptedMetadata,
  listInstalledStandardIds,
  replaceBetweenMarkers,
  resolveRepoRoot,
  resolveStandardsDir,
  rewriteStandardLinks,
} from '../src/adopt-standards.js';

const tempDirs: string[] = [];

/**
 * Creates an isolated temporary directory and registers it for cleanup.
 * @returns Absolute path to the temporary directory.
 */
function createTempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), 'famiglio-adopt-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir !== undefined) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('resolveRepoRoot and resolveStandardsDir', () => {
  it('resolves the current repository root inside a Git work tree', () => {
    const root = resolveRepoRoot(process.cwd());
    expect(root).toBe(path.resolve(process.cwd()));
  });

  it('falls back to cwd when outside a Git repository', () => {
    const dir = createTempDir();
    expect(resolveRepoRoot(dir)).toBe(dir);
  });

  it('defaults to {repoRoot}/docs/standards and accepts paths inside repoRoot', () => {
    const root = createTempDir();

    expect(resolveStandardsDir(root)).toBe(
      path.join(root, 'docs', 'standards'),
    );
    expect(resolveStandardsDir(root, './custom/standards', root)).toBe(
      path.join(root, 'custom', 'standards'),
    );
  });

  it('rejects empty --dir and paths escaping repoRoot (IV-6)', () => {
    const root = createTempDir();

    expect(() => resolveStandardsDir(root, ' '.repeat(3), root)).toThrow(
      'non-empty path',
    );
    expect(() => resolveStandardsDir(root, '../outside', root)).toThrow(
      'outside the repository root',
    );
  });
});

describe('rewriteStandardLinks', () => {
  it('keeps links to adopted standards relative and points non-adopted links to rede release', () => {
    const input = [
      'See [Naming](./naming.md) and [Secrets](./secrets.md#rules).',
      'Also `[Inline](./secrets.md)` stays unchanged.',
      '```md',
      'See [Fenced](./secrets.md).',
      '```',
      'External [Site](https://example.com) stays unchanged.',
    ].join('\n');

    const output = rewriteStandardLinks(
      input,
      new Set(['naming']),
      'https://github.com/famiglio/rede/blob/v0.10.0',
    );

    expect(output).toContain('[Naming](./naming.md)');
    expect(output).toContain(
      '[Secrets](https://github.com/famiglio/rede/blob/v0.10.0/standards/secrets.md#rules)',
    );
    expect(output).toContain('`[Inline](./secrets.md)`');
    expect(output).toContain('See [Fenced](./secrets.md).');
    expect(output).toContain('[Site](https://example.com)');
  });

  it('handles pathological ReDoS-like inputs and multi-backtick spans in linear time', () => {
    const pathological = [
      '[\\'.repeat(10_000),
      '[](!'.repeat(10_000),
      `inline ${'`'.repeat(10_000)}`,
      '``code with [Link](./secrets.md)`` and [Real](./secrets.md)',
    ].join('\n');

    const start = performance.now();
    const output = rewriteStandardLinks(
      pathological,
      new Set(),
      'https://github.com/famiglio/rede/blob/v0.10.0',
    );
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(250);
    expect(output).toContain('``code with [Link](./secrets.md)``');
    expect(output).toContain(
      '[Real](https://github.com/famiglio/rede/blob/v0.10.0/standards/secrets.md)',
    );
  });
});

describe('extractAdoptedMetadata and replaceBetweenMarkers', () => {
  it('extracts title, summary, and must/must not requirements outside code blocks', () => {
    const md = [
      '---',
      'id: naming',
      'title: Naming',
      'summary: Predictable names everywhere.',
      '---',
      '',
      '## Requirements',
      '',
      '- **NM-1** (must) Use kebab-case',
      '  for new files.',
      '- **NM-2** (should) Sort scripts.',
      '- **NM-3** (must not) Use [spaces](./naming.md).',
      '',
      '```md',
      '- **NM-99** (must) Ignored example inside code fence.',
      '```',
    ].join('\n');

    expect(extractAdoptedMetadata('naming', md)).toEqual({
      id: 'naming',
      title: 'Naming',
      summary: 'Predictable names everywhere.',
      always: [
        '- **NM-1** (must) Use kebab-case for new files.',
        '- **NM-3** (must not) Use spaces.',
      ],
    });
  });

  it('replaces existing marker blocks while preserving surrounding text', () => {
    const initial = 'Header\n\n<!-- start -->\n\nold\n\n<!-- end -->\n\nFooter';
    const updated = replaceBetweenMarkers(
      initial,
      '<!-- start -->',
      '<!-- end -->',
      'new',
      '## Heading',
    );

    expect(updated).toBe(
      'Header\n\n<!-- start -->\n\nnew\n\n<!-- end -->\n\nFooter',
    );
  });
});

describe('applyAdoptedStandards', () => {
  it('writes standards, README.md, and AGENTS.md while preserving *.local.md and existing files', () => {
    const root = createTempDir();
    const standardsDir = path.join(root, 'docs', 'standards');
    const namingMd = [
      '---',
      'id: naming',
      'title: Naming',
      'summary: Predictable file and script names.',
      '---',
      '',
      '# Naming',
      '',
      'See [Secrets](./secrets.md).',
      '',
      '## Requirements',
      '',
      '- **NM-1** (must) Use kebab-case.',
    ].join('\n');

    writeFileSync(
      path.join(root, 'AGENTS.md'),
      '# AGENTS.md\n\nCustom intro.\n',
    );

    const first = applyAdoptedStandards({
      repoRoot: root,
      standardsDir,
      version: '0.10.0',
      downloadedFiles: new Map([['naming', namingMd]]),
    });

    expect(first.tag).toBe('v0.10.0');
    expect(first.adoptedIds).toEqual(['naming']);
    expect(listInstalledStandardIds(standardsDir)).toEqual(['naming']);

    const writtenNaming = readFileSync(
      path.join(standardsDir, 'naming.md'),
      'utf8',
    );
    expect(writtenNaming).toContain(
      'https://github.com/famiglio/rede/blob/v0.10.0/standards/secrets.md',
    );

    const writtenReadme = readFileSync(
      path.join(standardsDir, 'README.md'),
      'utf8',
    );
    expect(writtenReadme).toContain(
      '- [Naming](naming.md): Predictable file and script names. (rede v0.10.0)',
    );

    // Add a local departure file and adopt a second standard without losing naming.md or naming.local.md.
    writeFileSync(
      path.join(standardsDir, 'naming.local.md'),
      '# Local departure\n',
    );
    const secretsMd = [
      '---',
      'id: secrets',
      'title: Secrets',
      'summary: Keep secrets out of Git.',
      '---',
      '',
      '## Requirements',
      '',
      '- **SC-1** (must not) Commit secrets.',
    ].join('\n');

    const second = applyAdoptedStandards({
      repoRoot: root,
      standardsDir,
      version: '0.10.0',
      downloadedFiles: new Map([['secrets', secretsMd]]),
    });

    expect(second.adoptedIds).toEqual(['naming', 'secrets']);
    expect(
      readFileSync(path.join(standardsDir, 'naming.local.md'), 'utf8'),
    ).toBe('# Local departure\n');

    const agents = readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
    expect(agents).toContain('Custom intro.');
    expect(agents).toContain('### Naming');
    expect(agents).toContain(
      'Departures of this project: [naming.local.md](docs/standards/naming.local.md).',
    );
    expect(agents).toContain('### Secrets');
    expect(agents).toContain('- **SC-1** (must not) Commit secrets.');
  });
});
