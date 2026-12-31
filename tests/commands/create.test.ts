/**
 * @file Tests of `famiglio create`, with the real Git in temporary folders,
 *   and fake `gh`, `npx`, `pnpm` and `uv` programs: nothing uses the network.
 */

import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  appendFile,
  mkdir,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { findProgram } from '../../src/core/process/find-program.ts';
import { runOrFail } from '../../src/core/process/run-or-fail.ts';
import { main } from '../../src/main.ts';
import { collector, DOWN, input, temporaryFolder } from '../helpers.ts';
import { answerNpm, publishRede, useFakeRede } from '../rede.ts';

/**
 * What `main` returned and printed.
 */
interface Result {
  code: number;
  stdout: string;
  stderr: string;
}

/**
 * The folders and the environment of one test.
 */
const place = {
  work: '',
  bin: '',
  env: {} as NodeJS.ProcessEnv,
};

/**
 * Adds a fake program, which records its arguments in `<name>.log`.
 * @param name - The name of the program.
 * @param script - The rest of the shell script.
 */
async function fake(name: string, script: string): Promise<void> {
  await writeFile(
    path.join(place.bin, name),
    `#!/bin/sh\necho "$@" >> "${place.bin}/${name}.log"\n${script}\n`,
    { mode: 0o755 },
  );
}

/**
 * Adds a fake `gh`, which is logged in as luna.
 * @param repo - What it does when it looks for the repository.
 * @param creation - What it does when it creates the repository.
 * @param owner - What GitHub says about the owner, in JSON.
 */
async function fakeGh(
  repo: string,
  creation = 'exit 0',
  owner = '{"__typename":"Organization","viewerCanCreateRepositories":true}',
): Promise<void> {
  await fake(
    'gh',
    `case "$1 $2" in\n"api user") echo luna ;;\n"api graphql") echo '{"data":{"repositoryOwner":${owner}}}' ;;\n"repo create") ${creation} ;;\n*) ${repo} ;;\nesac`,
  );
}

/**
 * Reads how the fake `gh` was used.
 * @returns The arguments, with one line for each time.
 */
async function ghLog(): Promise<string> {
  return readFile(path.join(place.bin, 'gh.log'), 'utf8');
}

/**
 * Runs `famiglio create`.
 * @param args - The arguments after `create`.
 * @param answers - The keys of a person for each question, if there is one.
 * @returns The exit code and what was printed.
 */
async function create(args: string[], answers?: string[]): Promise<Result> {
  const isTTY = answers !== undefined;
  const stdout = collector(isTTY);
  const stderr = collector(isTTY);
  const code = await main(['create', ...args], {
    stdin: input(isTTY, answers ?? []),
    stdout,
    stderr,
    env: { ...place.env, NO_COLOR: '1' },
    cwd: place.work,
  });

  return { code, stdout: stdout.text, stderr: stderr.text };
}

beforeEach(async () => {
  const root = await temporaryFolder();
  const git = await findProgram('git', process.env['PATH'] ?? '');

  place.work = path.join(root, 'work');
  place.bin = path.join(root, 'bin');
  await mkdir(place.work);
  await mkdir(place.bin);
  await symlink(git ?? '', path.join(place.bin, 'git'));
  // The fakes need a shell and its basic programs, but not the real pnpm or gh.
  for (const name of ['sh', 'cat']) {
    const file = await findProgram(name, '/bin:/usr/bin');

    await symlink(file ?? '', path.join(place.bin, name));
  }

  await writeFile(
    path.join(root, '.gitconfig'),
    '[user]\n\tname = Luna Rossi\n\temail = luna@example.com\n',
  );
  place.env = { PATH: place.bin, HOME: root, GIT_CONFIG_NOSYSTEM: '1' };
  await useFakeRede(root);
  await publishRede(root, { ...place.env, PATH: process.env['PATH'] }, '1.0.0');
  await fake('gh', 'echo luna');
  await fake('npx', 'mkdir -p .agents/skills; echo "$4" >> skills-lock.json');
  await fake('pnpm', 'echo "lockfileVersion: 9" > pnpm-lock.yaml');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('create', () => {
  it('writes the project, installs the tools and makes one commit', async () => {
    const result = await create(['moon']);
    const target = path.join(place.work, 'moon');

    expect(result.stderr).not.toContain('famiglio:');
    expect(result.code).toBe(0);
    expect(result.stdout).toContain(`moon is ready in ${target}`);

    const git = async (...args: string[]): Promise<string> =>
      runOrFail('git', args, { cwd: target, env: place.env });

    expect(await git('log', '--format=%an %s')).toBe(
      'Luna Rossi chore: create the project with famiglio\n',
    );
    expect(await git('branch', '--show-current')).toBe('main\n');
    expect(await git('status', '--porcelain')).toBe('');
    expect(await git('ls-files')).toContain('pnpm-lock.yaml');
    expect(await readFile(path.join(place.bin, 'pnpm.log'), 'utf8')).toBe(
      'install --no-frozen-lockfile\n',
    );
    expect(await readFile(path.join(target, 'SECURITY.md'), 'utf8')).toContain(
      'https://github.com/luna/moon/',
    );
  });

  it('adds the standards that every project needs', async () => {
    const result = await create(['moon']);
    const target = path.join(place.work, 'moon');

    expect(result.code).toBe(0);
    expect(await readdir(path.join(target, 'docs/standards'))).toEqual([
      'git-commits.md',
      'secrets.md',
    ]);
    expect(await readFile(path.join(target, 'AGENTS.md'), 'utf8')).toContain(
      '- [The secrets](docs/standards/secrets.md), from rede 1.0.0',
    );
  });

  it('records the hash that each file has at the end', async () => {
    await create(['moon']);

    const target = path.join(place.work, 'moon');
    const record = JSON.parse(
      await readFile(
        path.join(target, '.config/famiglio/famiglio.json'),
        'utf8',
      ),
    ) as { files: Record<string, string> };

    for (const [file, sha256] of Object.entries(record.files)) {
      const text = await readFile(path.join(target, file));

      expect(createHash('sha256').update(text).digest('hex'), file).toBe(
        sha256,
      );
    }

    // A file that somebody edited still counts as edited.
    await appendFile(path.join(target, 'AGENTS.md'), 'Mine.\n');
    await publishRede(
      path.dirname(place.work),
      { ...place.env, PATH: process.env['PATH'] },
      '1.1.0',
    );
    await main(['add', 'standards', '--for', 'all'], {
      stdin: input(false),
      stdout: collector(false),
      stderr: collector(false),
      env: place.env,
      cwd: target,
    });

    const agents = await readFile(path.join(target, 'AGENTS.md'), 'utf8');

    expect(agents).toContain('from rede 1.1.0');
    expect(
      await readFile(
        path.join(target, '.config/famiglio/famiglio.json'),
        'utf8',
      ),
    ).toContain(record.files['AGENTS.md']);
  });

  it('adds the skills of the tools that the template uses', async () => {
    const result = await create(['moon']);
    const target = path.join(place.work, 'moon');

    expect(result.code).toBe(0);
    expect(await readFile(path.join(target, 'skills-lock.json'), 'utf8')).toBe(
      'famiglio/rites\nfamiglio/cantrips\nfamiglio/spellbook\n',
    );
    expect(
      await runOrFail('git', ['ls-files', 'skills-lock.json'], {
        cwd: target,
        env: place.env,
      }),
    ).toBe('skills-lock.json\n');
  });

  it('adds only the skills of --skills', async () => {
    await create(['moon', '--skills', 'rites']);

    expect(await readFile(path.join(place.bin, 'npx.log'), 'utf8')).toMatch(
      /^--yes skills@1 add famiglio\/rites .*\n$/,
    );
  });

  it('needs no npx with --skills none', async () => {
    await rm(path.join(place.bin, 'npx'));

    const without = await create(['moon', '--skills', 'none']);
    const withSkills = await create(['sun']);

    expect(without.code).toBe(0);
    expect(withSkills.code).toBe(1);
    expect(withSkills.stderr).toContain('npx is missing');
    expect(await readdir(place.work)).toEqual(['moon']);
  });

  it('refuses skills that do not exist before any work', async () => {
    const result = await create(['moon', '--skills', 'rites,nope']);

    expect(result.code).toBe(2);
    expect(result.stderr).toContain('there are no skills of "nope"');
    expect(await readdir(place.work)).toEqual([]);
  });

  it('does not ask for rede with --no-standards', async () => {
    const result = await create(['moon', '--no-standards']);

    expect(result.code).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
    expect(existsSync(path.join(place.work, 'moon/docs'))).toBe(false);
  });

  it('leaves nothing when it cannot get the standards', async () => {
    answerNpm(new Response('', { status: 503 }));

    const result = await create(['moon']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('npm did not say');
    expect(await readdir(place.work)).toEqual([]);
  });

  it('takes --owner before the user of gh', async () => {
    const result = await create(['moon', '--owner', 'coven']);

    expect(result.code).toBe(0);
    expect(existsSync(path.join(place.bin, 'gh.log'))).toBe(false);
    expect(
      await readFile(path.join(place.work, 'moon/SECURITY.md'), 'utf8'),
    ).toContain('https://github.com/coven/moon/');
  });

  it('does not run pnpm with --no-install, and says what is left to do', async () => {
    const result = await create(['moon', '--no-install']);

    expect(result.code).toBe(0);
    expect(existsSync(path.join(place.bin, 'pnpm.log'))).toBe(false);
    expect(result.stderr).toContain('Run pnpm install');
  });

  it('accepts an empty folder, and keeps the description on one line', async () => {
    await mkdir(path.join(place.work, 'moon'));

    const result = await create(['moon', '-d', 'A\nfull "moon".']);
    const manifest = JSON.parse(
      await readFile(path.join(place.work, 'moon/package.json'), 'utf8'),
    ) as { description: string };

    expect(result.code).toBe(0);
    expect(manifest.description).toBe('A full "moon".');
  });

  it('refuses a folder that has files, and changes nothing there', async () => {
    await mkdir(path.join(place.work, 'moon'));
    await writeFile(path.join(place.work, 'moon/notes.txt'), 'mine');

    const result = await create(['moon']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('has files in it');
    expect(await readdir(path.join(place.work, 'moon'))).toEqual(['notes.txt']);
  });

  it.each([
    [['Moon'], '"Moon" is not a valid project name'],
    [['moon', 'sun'], 'create takes only one folder'],
    [['moon', '--owner', 'a--b'], '"a--b" is not a valid GitHub owner'],
    [['moon', '--template', 'nope'], '"nope" is not a template'],
    [[], '<folder> is missing'],
  ])('exits with 2 for %j', async (args, message) => {
    const result = await create(args);

    expect(result.code).toBe(2);
    expect(result.stderr).toContain(message);
    expect(await readdir(place.work)).toEqual([]);
  });

  describe('when gh does not know the owner', () => {
    beforeEach(async () => {
      await fake('gh', 'echo "not logged in" >&2; exit 4');
    });

    it.each([[[]], [['--yes']]])(
      'exits with 2 without a person to ask, with %j',
      async (args) => {
        const result = await create(['moon', ...args]);

        expect(result.code).toBe(2);
        expect(result.stderr).toContain('--owner is missing');
        expect(await readdir(place.work)).toEqual([]);
      },
    );

    it('asks for the template, the owner and the description in a terminal', async () => {
      const result = await create(
        ['moon'],
        ['', 'coven', 'A full moon.', 'none'],
      );
      const readme = await readFile(
        path.join(place.work, 'moon/README.md'),
        'utf8',
      );

      expect(result.code).toBe(0);
      expect(result.stderr).toMatch(
        /● base: \S.*\n│ {2}○ node: \S.*\n│ {2}○ monorepo: \S/,
      );
      expect(result.stderr).toContain('GitHub user or organization\n');
      expect(result.stderr).toContain(
        'Repository description, in one line\n│  The moon project.\n',
      );
      expect(result.stderr).toContain('or none\n│  rites cantrips spellbook\n');
      expect(existsSync(path.join(place.bin, 'npx.log'))).toBe(false);
      expect(readme).toContain('# moon\n\nA full moon.\n');
    });
  });

  it.each([
    ['', 'luna'],
    ['coven', 'coven'],
  ])(
    'offers the user of gh as the owner, and with the answer "%s" takes %s',
    async (answer, owner) => {
      const result = await create(
        ['moon'],
        ['', answer, '', 'A full moon.', 'none'],
      );

      expect(result.code).toBe(0);
      expect(result.stderr).toContain('GitHub user or organization\n│  luna\n');
      expect(
        await readFile(path.join(place.work, 'moon/SECURITY.md'), 'utf8'),
      ).toContain(`https://github.com/${owner}/moon/`);
    },
  );

  it('does not ask for the owner in a terminal with --yes', async () => {
    const result = await create(['moon', '--yes'], []);

    expect(result.code).toBe(0);
    // The sign of an open question.
    expect(result.stderr).not.toContain('◆');
    expect(
      await readFile(path.join(place.work, 'moon/SECURITY.md'), 'utf8'),
    ).toContain('https://github.com/luna/moon/');
  });

  describe('on GitHub', () => {
    const free = 'echo "gh: Not Found (HTTP 404)" >&2; exit 1';

    it.each(['private', 'public'])(
      'creates a %s repository for the owner after the first commit',
      async (visibility) => {
        // The fake fails when there is no commit to push yet.
        await fakeGh(free, 'git rev-parse --verify HEAD');

        const result = await create([
          'moon',
          '--owner',
          'coven',
          '--github',
          visibility,
        ]);

        expect(result.stderr).not.toContain('famiglio:');
        expect(result.code).toBe(0);
        expect(result.stdout).toContain(
          `coven/moon is on GitHub, and is ${visibility}`,
        );

        const log = await ghLog();

        expect(log.replace(/ -f query=.*/, '')).toBe(
          [
            'api user --jq .login',
            'api graphql -f login=coven',
            'api repos/coven/moon --jq .html_url',
            `repo create coven/moon --${visibility} --source=. --remote=origin --push`,
            '',
          ].join('\n'),
        );
      },
    );

    it.each([[[]], [['--yes']]])(
      'creates nothing there without the option, with %j',
      async (args) => {
        await fakeGh(free);

        const result = await create(['moon', ...args]);

        expect(result.code).toBe(0);
        expect(await ghLog()).toBe('api user --jq .login\n');
      },
    );

    it.each(['', 'secret'])('refuses "%s" as a value', async (value) => {
      const result = await create(['moon', `--github=${value}`]);

      expect(result.code).toBe(2);
      expect(result.stderr).toContain(`"${value}" is not a value of --github`);
      expect(await readdir(place.work)).toEqual([]);
    });

    it('needs gh', async () => {
      await rm(path.join(place.bin, 'gh'));

      const result = await create([
        'moon',
        '--owner',
        'luna',
        '--github',
        'private',
      ]);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('gh is missing');
      expect(await readdir(place.work)).toEqual([]);
    });

    it('needs gh to be logged in, also with --owner', async () => {
      await fake('gh', 'echo "not logged in" >&2; exit 4');

      const result = await create([
        'moon',
        '--owner',
        'luna',
        '--github',
        'private',
      ]);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('not logged in');
      expect(result.stderr).toContain('gh auth login');
      expect(await readdir(place.work)).toEqual([]);
    });

    it.each([
      ['null', 'GitHub has no user or organization with this name'],
      [
        '{"__typename":"Organization","viewerCanCreateRepositories":false}',
        'The organization does not let you create repositories',
      ],
      ['{"__typename":"User","isViewer":false}', 'It is another user'],
      ['"?"', 'GitHub did not say if you can create repositories for coven'],
    ])(
      'writes nothing when GitHub says %s about the owner',
      async (owner, message) => {
        await fakeGh(free, 'exit 0', owner);

        const result = await create([
          'moon',
          '--owner',
          'coven',
          '--github',
          'private',
        ]);

        expect(result.code).toBe(1);
        expect(result.stderr).toContain('for coven');
        expect(result.stderr).toContain(message);
        expect(await readdir(place.work)).toEqual([]);
        expect(await ghLog()).not.toContain('repo create');
      },
    );

    it('creates a repository for the person', async () => {
      await fakeGh(free, 'exit 0', '{"__typename":"User","isViewer":true}');

      const result = await create(['moon', '--github', 'private']);

      expect(result.code).toBe(0);
      expect(result.stdout).toContain('luna/moon is on GitHub');
    });

    it('writes nothing when the question about the owner fails', async () => {
      await fake(
        'gh',
        'case "$2" in user) echo luna ;; *) echo "HTTP 502" >&2; exit 1 ;; esac',
      );

      const result = await create(['moon', '--github', 'private']);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('HTTP 502');
      expect(await readdir(place.work)).toEqual([]);
    });

    it.each([
      [
        'the repository exists',
        'echo https://github.com/luna/moon',
        'luna/moon exists on GitHub already',
      ],
      [
        'GitHub does not say if it exists',
        'echo "HTTP 502" >&2; exit 1',
        'GitHub did not say if luna/moon exists',
      ],
    ])('writes nothing when %s', async (_case, repo, message) => {
      await fakeGh(repo);

      const result = await create(['moon', '--github', 'private']);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain(message);
      expect(await readdir(place.work)).toEqual([]);
      expect(await ghLog()).not.toContain('repo create');
    });

    it.each([
      [
        'the creation',
        'echo "not allowed" >&2; exit 1',
        'run there: gh repo create luna/moon --private',
      ],
      [
        'the push',
        'git remote add origin x; echo "not allowed" >&2; exit 1',
        'run there: git push --set-upstream origin main',
      ],
    ])(
      'keeps the project when %s fails, and says how to continue',
      async (_case, creation, next) => {
        await fakeGh(free, creation);

        const result = await create(['moon', '--github', 'private']);

        expect(result.code).toBe(1);
        expect(result.stderr).toContain('not allowed');
        expect(result.stderr).toContain(next);
        expect(result.stderr).not.toContain('delete them');
        expect(result.stdout).toContain('moon is ready in');
      },
    );

    it.each([
      ['private', DOWN, [], 'private'],
      ['public', DOWN + DOWN, ['y'], 'public'],
      ['public', DOWN + DOWN, ['n'], undefined],
      ['public', DOWN + DOWN, [''], undefined],
      ['no', '', [], undefined],
    ])(
      'asks in a terminal, and with %s, the keys %j and then %j creates: %s',
      async (answer, keys, confirmation, visibility) => {
        await fakeGh(free);

        const result = await create(
          ['moon'],
          ['', '', keys, 'A full moon.', 'none', ...confirmation],
        );
        const log = await ghLog();

        expect(result.code).toBe(0);
        expect(result.stdout).toContain('moon is ready in');
        expect(result.stderr).toContain('Create luna/moon on GitHub');
        // Only a public repository needs a second answer.
        expect(result.stderr.includes('Everyone can see luna/moon')).toBe(
          answer === 'public',
        );
        expect(/repo create luna\/moon --(\w+)/.exec(log)?.[1]).toBe(
          visibility,
        );
      },
    );

    it('does not ask to confirm --github public in a terminal', async () => {
      await fakeGh(free);

      const result = await create(
        ['moon', '--github', 'public'],
        ['', '', 'A full moon.', 'none'],
      );

      expect(result.code).toBe(0);
      expect(result.stderr).not.toContain('Everyone can see');
      expect(result.stdout).toContain('luna/moon is on GitHub, and is public');
    });
  });

  it('leaves nothing when Git does not know the person', async () => {
    await writeFile(path.join(place.work, '../.gitconfig'), '');
    await useFakeRede(path.dirname(place.work));

    const result = await create(['moon']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('Git does not know your name and email');
    expect(await readdir(place.work)).toEqual([]);
  });

  it('keeps an empty folder empty when Git does not know the person', async () => {
    await writeFile(path.join(place.work, '../.gitconfig'), '');
    await useFakeRede(path.dirname(place.work));
    await mkdir(path.join(place.work, 'moon'));

    const result = await create(['moon']);

    expect(result.stderr).toContain('Git does not know your name and email');
    expect(result.code).toBe(1);
    expect(await readdir(path.join(place.work, 'moon'))).toEqual([]);
  });

  describe('with a template for Node.js', () => {
    beforeEach(async () => {
      await fake('node', '');
    });

    it('installs the tools, and runs the checks before the commit', async () => {
      // Git finds no commit yet, each time that pnpm runs.
      await fake(
        'pnpm',
        `echo "lockfileVersion: 9" > pnpm-lock.yaml
git rev-parse --quiet --verify HEAD >> "${place.bin}/commits.log"
exit 0`,
      );

      const result = await create(['moon', '--template', 'node']);
      const target = path.join(place.work, 'moon');

      expect(result.stderr).not.toContain('famiglio:');
      expect(result.code).toBe(0);
      expect(await readFile(path.join(place.bin, 'pnpm.log'), 'utf8')).toBe(
        'install --no-frozen-lockfile\nrun lint+fmt:check\nrun lint:types\nrun test\n',
      );
      expect(await readFile(path.join(place.bin, 'commits.log'), 'utf8')).toBe(
        '',
      );

      const git = async (...args: string[]): Promise<string> =>
        runOrFail('git', args, { cwd: target, env: place.env });

      expect(await git('status', '--porcelain')).toBe('');
      expect(await git('ls-files')).toContain('src/greet.test.ts');
    });

    it('adds the standards of a Node.js project', async () => {
      await create(['moon', '--template', 'node']);

      expect(
        await readdir(path.join(place.work, 'moon/docs/standards')),
      ).toEqual(['git-commits.md', 'secrets.md', 'testing.md']);
    });

    it('creates a monorepo with its own standards and the same checks', async () => {
      const result = await create(['moon', '--template', 'monorepo']);
      const target = path.join(place.work, 'moon');

      expect(result.code).toBe(0);
      expect(await readdir(path.join(target, 'docs/standards'))).toEqual([
        'git-commits.md',
        'monorepos.md',
        'secrets.md',
        'testing.md',
      ]);
      expect(await readFile(path.join(place.bin, 'pnpm.log'), 'utf8')).toBe(
        'install --no-frozen-lockfile\nrun lint+fmt:check\nrun lint:types\nrun test\n',
      );
    });

    it('creates a Next.js app with the standards for the web, and builds it', async () => {
      const result = await create(['moon', '--template', 'nextjs']);
      const target = path.join(place.work, 'moon');

      expect(result.code).toBe(0);
      expect(await readdir(path.join(target, 'docs/standards'))).toEqual([
        'accessibility.md',
        'git-commits.md',
        'secrets.md',
        'testing.md',
      ]);
      expect(await readFile(path.join(place.bin, 'pnpm.log'), 'utf8')).toBe(
        'install --no-frozen-lockfile\nrun lint+fmt:check\nrun lint:types\nrun test\nrun build\n',
      );
    });

    it('creates a monorepo with a Next.js app and the standards for both, and builds it', async () => {
      const result = await create(['moon', '--template', 'nextjs-monorepo']);
      const target = path.join(place.work, 'moon');

      expect(result.code).toBe(0);
      expect(await readdir(path.join(target, 'docs/standards'))).toEqual([
        'accessibility.md',
        'git-commits.md',
        'monorepos.md',
        'secrets.md',
        'testing.md',
      ]);
      expect(await readFile(path.join(place.bin, 'pnpm.log'), 'utf8')).toBe(
        'install --no-frozen-lockfile\nrun lint+fmt:check\nrun lint:types\nrun test\nrun build\n',
      );
    });

    it('makes no commit when a check fails, and says why', async () => {
      // The tools give the reason on stdout, and pnpm adds its own on stderr.
      await fake(
        'pnpm',
        '[ "$2" != test ] || { echo "1 failed"; echo "[ELIFECYCLE]" >&2; exit 1; }',
      );

      const result = await create(['moon', '--template', 'node']);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('The project is not finished');
      expect(result.stderr).toContain('1 failed');
      await expect(
        runOrFail('git', ['rev-parse', '--verify', 'HEAD'], {
          cwd: path.join(place.work, 'moon'),
          env: place.env,
        }),
      ).rejects.toThrow('failed with exit code');
    });

    it('runs no checks with --no-install, and says which ones are left', async () => {
      const result = await create(['moon', '-t', 'node', '--no-install']);

      expect(result.code).toBe(0);
      expect(existsSync(path.join(place.bin, 'pnpm.log'))).toBe(false);
      expect(result.stderr).toContain(
        'run pnpm lint+fmt:check, pnpm lint:types, pnpm test',
      );
    });

    it('needs node and pnpm before any work', async () => {
      await rm(path.join(place.bin, 'node'));
      await rm(path.join(place.bin, 'pnpm'));

      const result = await create(['moon', '--template', 'node']);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('node, pnpm are missing');
      expect(await readdir(place.work)).toEqual([]);
    });

    it('uses the template that the person chooses in a terminal', async () => {
      const result = await create(['moon'], [DOWN, '', '', '', 'none']);

      expect(result.code).toBe(0);
      expect(existsSync(path.join(place.work, 'moon/src/greet.ts'))).toBe(true);
    });
  });

  describe('with the template for Python', () => {
    beforeEach(async () => {
      await fake('node', '');
      // Both programs write to one log, to see their order.
      await fake(
        'pnpm',
        `echo "lockfileVersion: 9" > pnpm-lock.yaml\necho "pnpm $*" >> "${place.bin}/all.log"`,
      );
      await fake(
        'uv',
        `echo "version = 1" > uv.lock\necho "uv $*" >> "${place.bin}/all.log"`,
      );
    });

    it('installs the packages with uv before the checks, and commits its lock file', async () => {
      const result = await create(['moon', '--template', 'python']);
      const target = path.join(place.work, 'moon');

      expect(result.stderr).not.toContain('famiglio:');
      expect(result.code).toBe(0);
      expect(await readFile(path.join(place.bin, 'all.log'), 'utf8')).toBe(
        'pnpm install --no-frozen-lockfile\nuv sync\npnpm run lint+fmt:check\npnpm run lint:types\npnpm run test\n',
      );
      expect(await readdir(path.join(target, 'docs/standards'))).toEqual([
        'git-commits.md',
        'python.md',
        'secrets.md',
        'testing.md',
      ]);
      expect(
        await runOrFail('git', ['ls-files'], { cwd: target, env: place.env }),
      ).toContain('uv.lock');
    });

    it('needs uv before any work, and says where to get it', async () => {
      await rm(path.join(place.bin, 'uv'));

      const result = await create(['moon', '--template', 'python']);

      expect(result.code).toBe(1);
      expect(result.stderr).toContain('uv is missing');
      expect(result.stderr).toContain('https://docs.astral.sh/uv/');
      expect(await readdir(place.work)).toEqual([]);
    });

    it('does not need uv with --no-install, and says to run it later', async () => {
      await rm(path.join(place.bin, 'uv'));

      const result = await create(['moon', '-t', 'python', '--no-install']);

      expect(result.code).toBe(0);
      expect(result.stderr).toContain('Run pnpm install and uv sync');
    });
  });

  it('lists what is left when a step fails halfway', async () => {
    await fake('pnpm', 'echo "no network" >&2; exit 1');

    const result = await create(['moon']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('The project is not finished');
    expect(result.stderr).toContain('no network');
    expect(result.stderr).toMatch(/still has: .*\.git, .*README\.md/);
  });

  it('names the programs that are missing before any work', async () => {
    place.env['PATH'] = path.join(place.work, 'nothing');

    const result = await create(['moon', '--owner', 'luna']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('git, pnpm, npx are missing');
    expect(await readdir(place.work)).toEqual([]);
  });
});
