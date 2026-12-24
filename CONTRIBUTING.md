# Contribute to famiglio

Thank you for your help. The [Famiglio contributing guide](https://github.com/famiglio/.github/blob/main/CONTRIBUTING.md) explains how we work with issues, commits and pull requests, and our [Code of Conduct](https://github.com/famiglio/.github/blob/main/CODE_OF_CONDUCT.md) applies here too. This page says what is different in this repository.

Do not report a vulnerability in a public issue. Follow the [security policy](SECURITY.md).

## Set up

1. Install Git, Node.js in the version of `.nvmrc`, and [pnpm](https://pnpm.io/installation).
2. Fork the repository, clone your fork, and open its folder.
3. Run `pnpm install`. It also installs the Git hooks, and adds the [shared Git configuration](https://github.com/famiglio/spellbook/tree/main/packages/git-config) to this clone only.
4. Run `pnpm lint+fmt:check`, `pnpm lint:types`, `pnpm test` and `pnpm build`. They end without errors.

## Scripts

| Script                | What it does                                                                             | Changes files |
| --------------------- | ---------------------------------------------------------------------------------------- | ------------- |
| `lint`                | Checks the files with ESLint                                                             | No            |
| `lint:fix`            | Fixes what ESLint can fix                                                                | Yes           |
| `lint:types`          | Checks the types of `src/`, `tests/` and the configuration files                         | No            |
| `lint:commit`         | Checks the messages of the commits that are not on `origin/main`                         | No            |
| `fmt`                 | Checks the format with Prettier                                                          | No            |
| `fmt:fix`             | Formats the files                                                                        | Yes           |
| `lint+fmt:check`      | Runs `lint` and `fmt`                                                                    | No            |
| `lint+fmt:fix`        | Runs `lint:fix` and `fmt:fix`                                                            | Yes           |
| `test`                | Runs the tests in `tests/` with Vitest                                                   | No            |
| `build`               | Compiles `src/` to `dist/`                                                               | Yes           |
| `validate:configs`    | Checks the configuration of Lefthook and Renovate. It downloads Renovate, which is large | No            |
| `sync:fix:config:git` | Adds the shared Git configuration to this clone. `pnpm install` runs it                  | Yes           |
| `commit`              | Asks questions, and writes the commit message                                            | No            |

## Git hooks

- Before a commit, ESLint and Prettier fix the staged files.
- Commitlint then checks the commit message.
- After a pull, a merge or a change of branch, pnpm installs the dependencies again if the lock file changed.

## Checks on GitHub

Each pull request runs these checks, most of them with the same scripts as your computer:

| Check        | What it runs                                                |
| ------------ | ----------------------------------------------------------- |
| Code quality | `lint`, `lint:types`, `fmt`, `test` and `build`             |
| Configs      | `validate:config:lefthook` and `validate:config:renovate`   |
| PR title     | Commitlint on the title, and `lint:commit`                  |
| Workflows    | actionlint and zizmor on the workflows. No script runs them |

The rules in `.github/rulesets/protect-default-branch.json` require the four checks, and allow only a squash merge. To change a rule, change the file in a pull request first. An administrator then applies it on GitHub.

## Make a change

- Work on an issue of the [plan](https://github.com/famiglio/famiglio/issues/21), and say in a comment that you work on it.
- Do not edit the agent skills in `.agents/skills/`: they come from other repositories.
- After a change in `templates/`, create a project with the built command, and run the checks of that project:

  ```sh
  pnpm build
  node dist/cli.js create "$(mktemp -d)/my-project"
  ```

- Before you open a pull request, run `pnpm lint+fmt:check`, `pnpm lint:types`, `pnpm test` and `pnpm build`.
