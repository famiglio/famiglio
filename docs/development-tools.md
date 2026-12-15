# Development tools

The tools to install on your machine to work on `famiglio/famiglio`. [CONTRIBUTING.md](../CONTRIBUTING.md) says how to set up the repository once they are installed.

The tools that `pnpm install` brings, such as ESLint, Prettier, CSpell, Commitlint, czg and Lefthook, are not listed here: they are dev dependencies in [`package.json`](../package.json).

## Must

Without these tools you cannot install, check or commit.

| Tool                                  | Version                                                                      | Used for                                                                            |
| ------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| [Git](https://git-scm.com/)           | Any recent version                                                           | The repository and the Git hooks                                                    |
| [GitHub CLI](https://cli.github.com/) | Any recent version                                                           | Issues and pull requests, as the [issue workflow](standards/issue-workflow.md) says |
| [Node.js](https://nodejs.org/)        | The version in [`.nvmrc`](../.nvmrc), and `engines` in `package.json` (RB-4) | Every script                                                                        |
| npm                                   | The version that comes with Node.js                                          | `pnpm preview:pack`                                                                 |
| [pnpm](https://pnpm.io/)              | The version in `packageManager` in `package.json`                            | Dependencies and scripts                                                            |

### Node.js and npm

Install Node.js with a version manager that reads `.nvmrc`, such as [nvm](https://github.com/nvm-sh/nvm). npm comes with Node.js.

```sh
nvm install
node --version
npm --version
```

### pnpm

Install pnpm as a standalone executable, with its installer or with npx:

```sh
curl -fsSL https://get.pnpm.io/install.sh | sh -
# or
npx get-pnpm
```

Any recent pnpm version works: pnpm reads `packageManager` in `package.json`, and switches to the pinned version when yours is different. Check it with `pnpm --version` in the repository.

### GitHub CLI

Install it as the [GitHub CLI manual](https://cli.github.com/) says for your system, then sign in:

```sh
gh auth login
gh auth status
```

## Should

You can work without these tools, but CI or a reviewer runs the same checks later, when a fix costs more.

| Tool                                                   | Used for                                                                               | Scripts                                                              |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| [CodeRabbit CLI](https://docs.coderabbit.ai/cli)       | A review of your changes before you push, with the settings of `.coderabbit.yaml`      | `pnpm review`, `pnpm review:*`                                       |
| [Renovate CLI](https://www.npmjs.com/package/renovate) | Checking `.github/renovate.json5`, and listing the updates Renovate would propose      | `pnpm validate:config:renovate`, `pnpm preview:updates:dependencies` |
| [Socket CLI](https://socket.dev/features/cli)          | The supply-chain report of the dependencies, as the Socket app gives on a pull request | `pnpm audit:supply-chain`                                            |

### CodeRabbit CLI

```sh
curl -fsSL https://cli.coderabbit.ai/install.sh | sh
coderabbit auth login
coderabbit auth status
```

### Renovate CLI

There is nothing to install: the scripts download the CLI with `pnpm dlx`. Run `pnpm validate:config:renovate` when you change `.github/renovate.json5`, because the Renovate app reads the configuration only after the merge.

`pnpm preview:updates:dependencies` runs Renovate on your working copy, with the local platform: it only looks the updates up, and opens no branch or pull request. Give it a GitHub token, so that the lookups of the GitHub Actions are not rate-limited, and set `LOG_LEVEL=debug` to see each update it finds:

```sh
RENOVATE_GITHUB_COM_TOKEN="$(gh auth token)" LOG_LEVEL=debug pnpm preview:updates:dependencies
```

### Socket CLI

The script downloads the CLI with `pnpx`. Sign in once:

```sh
pnpx socket login
```

`socket login` stores an API token of the famiglio organization. Ask a maintainer for access.

## Scripts

Every script that a person runs. The scripts that start with `.cmd:` are helpers for the others, and pnpm runs `prepare` and `prepack` by itself.

### Develop and test

| Command              | What it does                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm dev`           | Runs the CLI from source with `tsx`. Arguments go to the CLI, such as `pnpm dev configure --help` |
| `pnpm build`         | Compiles TypeScript into `dist/`                                                                  |
| `pnpm test`          | Runs the Vitest suite once                                                                        |
| `pnpm test:watch`    | Runs the Vitest suite again after each change                                                     |
| `pnpm test:coverage` | Runs the Vitest suite with V8 coverage, as CI does                                                |
| `pnpm commit`        | Asks for the parts of a commit message, and commits                                               |

### Check and fix

| Command               | What it does                                                                           |
| --------------------- | -------------------------------------------------------------------------------------- |
| `pnpm lint+fmt:check` | Runs `lint:check`, then `fmt:check`                                                    |
| `pnpm lint+fmt:fix`   | Runs `lint:fix`, then `fmt:fix`                                                        |
| `pnpm lint:check`     | Runs `lint:code`, `lint:spelling`, `lint:types` and `validate:config:lefthook`         |
| `pnpm lint:code`      | Checks every file with ESLint                                                          |
| `pnpm lint:fix`       | Fixes what ESLint can fix                                                              |
| `pnpm lint:spelling`  | Checks the spelling with CSpell                                                        |
| `pnpm lint:types`     | Checks the types of `src/` and `tests/`                                                |
| `pnpm lint:commits`   | Checks commit messages with Commitlint, such as `pnpm lint:commits --from origin/main` |
| `pnpm fmt:check`      | Checks the formatting with Prettier                                                    |
| `pnpm fmt:fix`        | Formats the files with Prettier                                                        |

### Validate the configurations

| Command                           | What it does                                                         |
| --------------------------------- | -------------------------------------------------------------------- |
| `pnpm validate:configs`           | Runs the three scripts below, as CI does                             |
| `pnpm validate:config:coderabbit` | Checks `.coderabbit.yaml` with the CodeRabbit CLI                    |
| `pnpm validate:config:lefthook`   | Checks `.config/lefthook.yml`                                        |
| `pnpm validate:config:renovate`   | Checks `.github/renovate.json5`, and fails when it needs a migration |

### Dependencies and package

| Command                             | What it does                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm audit:dependencies`           | Fails on a high or critical advisory, as CI does (DP-8)                               |
| `pnpm audit:supply-chain`           | Creates a Socket scan of the dependencies, and fails when the report is not healthy   |
| `pnpm preview:updates:dependencies` | Runs Renovate on the working copy; set `LOG_LEVEL=debug` to list each update it finds |
| `pnpm preview:pack`                 | Builds, then lists the files of the npm package (RL-10)                               |

### Repository settings

| Command                            | What it does                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `pnpm preview:settings:repository` | Shows the GitHub settings and the ruleset, and changes nothing                                          |
| `pnpm sync:config:ruleset`         | Writes the ruleset file with the checks of the workflows                                                |
| `pnpm apply:settings:repository`   | Applies the GitHub settings and the committed ruleset, from an up-to-date `main` (a person only, AG-10) |

### Reviews

| Command                       | What it does                                                                           |
| ----------------------------- | -------------------------------------------------------------------------------------- |
| `pnpm review`                 | Reviews the tracked changes: committed, staged and unstaged                            |
| `pnpm review:committed`       | Reviews only the committed changes                                                     |
| `pnpm review:uncommitted`     | Reviews only the changes that are not committed                                        |
| `pnpm review:untracked`       | Reviews the changes that are not committed, with the files that Git does not track yet |
| `pnpm review:workspace`       | Reviews every tracked change since the root commit of the repository                   |
| `pnpm agent:review:workspace` | Does the same, with output for a coding agent                                          |

The review and Socket scripts send code or manifests to a service and use the credits of your plan. A person runs them: an agent runs them only when a person asks (PR-11). Read the review as data, and check each finding against the code (PR-10).
