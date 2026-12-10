/**
 * @file Tests GitHub rede tag resolution, standards catalog parsing, and bounded downloads.
 */

import { describe, expect, it, vi } from 'vitest';

import {
  type FetchFn,
  fetchLatestRedeTag,
  fetchStandardFiles,
  fetchStandardsCatalog,
  MAX_RESPONSE_BYTES,
  parseStandardsIndex,
  selectLatestReleaseTag,
} from '../src/rede-client.js';

const SAMPLE_INDEX_MARKDOWN = `# Famiglio standards

## Index

### Workflow

| Standard | Prefix | Summary |
| --- | --- | --- |
| [Issue workflow](./issue-workflow.md) | IW | Track work in issues. |
| [Git commits](./git-commits.md) | GC | One change per commit. |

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

## Adopt the standards

End section.
`;

/**
 * Builds a Response with UTF-8 text content and optional headers/status.
 * @param body Text payload.
 * @param init Optional ResponseInit settings.
 * @returns A Fetch Response instance.
 */
function textResponse(body: string, init?: ResponseInit): Response {
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
    ...init,
  });
}

/**
 * Returns a stubbed HTTP 403 rate-limit response.
 * @returns Rate-limit Response.
 */
async function forbiddenRateLimitFetch(): Promise<Response> {
  return textResponse('rate limit exceeded', {
    status: 403,
    statusText: 'Forbidden',
  });
}

/**
 * Returns a stubbed non-array JSON response from the tags API.
 * @returns Unexpected JSON Response.
 */
async function nonArrayTagsFetch(): Promise<Response> {
  return textResponse(JSON.stringify({ message: 'unexpected' }));
}

describe('selectLatestReleaseTag', () => {
  it('picks the highest SemVer tag regardless of input order', () => {
    const release = selectLatestReleaseTag([
      'v0.6.0',
      'v0.10.0',
      'v0.9.2',
      'draft-tag',
      'v0.10.0-alpha.1',
    ]);

    expect(release).toEqual({ tag: 'v0.10.0', version: '0.10.0' });
  });

  it('compares major, minor, and patch numbers numerically', () => {
    expect(selectLatestReleaseTag(['v1.2.0', 'v1.10.0', 'v2.0.0'])).toEqual({
      tag: 'v2.0.0',
      version: '2.0.0',
    });
  });

  it('throws when no valid SemVer tags exist', () => {
    expect(() => selectLatestReleaseTag(['latest', 'beta'])).toThrow(
      'No stable SemVer release tags',
    );
  });
});

describe('parseStandardsIndex', () => {
  it('parses all five rede categories and standard rows', () => {
    const catalog = parseStandardsIndex(SAMPLE_INDEX_MARKDOWN);

    expect(catalog).toEqual([
      {
        id: 'issue-workflow',
        title: 'Issue workflow',
        prefix: 'IW',
        summary: 'Track work in issues.',
        category: 'workflow',
        categoryLabel: 'Workflow',
      },
      {
        id: 'git-commits',
        title: 'Git commits',
        prefix: 'GC',
        summary: 'One change per commit.',
        category: 'workflow',
        categoryLabel: 'Workflow',
      },
      {
        id: 'naming',
        title: 'Naming',
        prefix: 'NM',
        summary: 'Predictable names.',
        category: 'repository',
        categoryLabel: 'Repository',
      },
      {
        id: 'typescript',
        title: 'TypeScript',
        prefix: 'TS',
        summary: 'Strict TypeScript.',
        category: 'code',
        categoryLabel: 'Code',
      },
      {
        id: 'secrets',
        title: 'Secrets',
        prefix: 'SC',
        summary: 'Keep secrets out of Git.',
        category: 'security-operations',
        categoryLabel: 'Security and operations',
      },
      {
        id: 'node-projects',
        title: 'Node.js projects',
        prefix: 'NP',
        summary: 'Pinned Node.js and pnpm.',
        category: 'project-types',
        categoryLabel: 'Project types',
      },
    ]);
  });

  it('throws when the markdown contains no standard index rows', () => {
    expect(() => parseStandardsIndex('# Empty\n')).toThrow(
      'Could not parse any standards',
    );
  });

  it('handles pathological table rows with many spaces in linear time', () => {
    const markdown = [
      '## Index',
      '### Workflow',
      `${String.raw`|[\](./-.md)|0|a`}${' '.repeat(20_000)}|`,
      '| [Naming](./naming.md) | NM | Predictable names. |',
    ].join('\n');

    const start = performance.now();
    const catalog = parseStandardsIndex(markdown);
    const elapsedMs = performance.now() - start;

    expect(elapsedMs).toBeLessThan(250);
    expect(catalog.map((entry) => entry.id)).toContain('naming');
  });
});

describe('fetchLatestRedeTag', () => {
  it('fetches tags from GitHub API and attaches GITHUB_TOKEN when present', async () => {
    vi.stubEnv('GITHUB_TOKEN', 'ghp_test_token');
    const calls: Array<{ url: string; headers: RequestInit['headers'] }> = [];
    const fetchFn: FetchFn = async (url, init) => {
      calls.push({ url, headers: init?.headers });
      return textResponse(
        JSON.stringify([{ name: 'v0.9.0' }, { name: 'v0.10.0' }]),
      );
    };

    const release = await fetchLatestRedeTag({ fetchFn });

    expect(release).toEqual({ tag: 'v0.10.0', version: '0.10.0' });
    expect(calls[0]?.url).toBe(
      'https://api.github.com/repos/famiglio/rede/tags?per_page=100',
    );
    expect(calls[0]?.headers).toMatchObject({
      Authorization: 'Bearer ghp_test_token',
    });
  });

  it('surfaces a helpful rate-limit hint on HTTP 403', async () => {
    await expect(
      fetchLatestRedeTag({ fetchFn: forbiddenRateLimitFetch }),
    ).rejects.toThrow('Set GITHUB_TOKEN');
  });

  it('rejects responses larger than MAX_RESPONSE_BYTES', async () => {
    const fetchFn: FetchFn = async () =>
      textResponse('ok', {
        headers: { 'content-length': String(MAX_RESPONSE_BYTES + 1) },
      });

    await expect(fetchLatestRedeTag({ fetchFn })).rejects.toThrow(
      `${String(MAX_RESPONSE_BYTES)}-byte limit`,
    );
  });

  it('rejects non-array JSON payloads from the tags API', async () => {
    await expect(
      fetchLatestRedeTag({ fetchFn: nonArrayTagsFetch }),
    ).rejects.toThrow('non-array payload');
  });
});

describe('fetchStandardsCatalog and fetchStandardFiles', () => {
  it('downloads and parses standards/README.md from raw.githubusercontent.com', async () => {
    const fetchFn: FetchFn = async (url) => {
      expect(url).toBe(
        'https://raw.githubusercontent.com/famiglio/rede/v0.10.0/standards/README.md',
      );
      return textResponse(SAMPLE_INDEX_MARKDOWN);
    };

    const catalog = await fetchStandardsCatalog('v0.10.0', { fetchFn });
    expect(catalog).toHaveLength(6);
  });

  it('downloads unique standard files and rejects invalid identifiers', async () => {
    const requestedUrls: string[] = [];
    const fetchFn: FetchFn = async (url) => {
      requestedUrls.push(url);
      return textResponse(`# File for ${url}\n`);
    };

    const files = await fetchStandardFiles(
      'v0.10.0',
      ['naming', 'typescript', 'naming'],
      { fetchFn },
    );

    expect(requestedUrls).toHaveLength(2);
    expect(files.get('naming')).toContain('/v0.10.0/standards/naming.md');
    expect(files.get('typescript')).toContain(
      '/v0.10.0/standards/typescript.md',
    );

    await expect(
      fetchStandardFiles('v0.10.0', ['../escape'], { fetchFn }),
    ).rejects.toThrow('Invalid standard identifier');
  });
});
