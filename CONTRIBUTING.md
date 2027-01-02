# Contribute to famiglio

Thank you for your help. The [Famiglio contributing guide](https://github.com/famiglio/.github/blob/main/CONTRIBUTING.md) explains how we work with issues, commits and pull requests, and our [Code of Conduct](https://github.com/famiglio/.github/blob/main/CODE_OF_CONDUCT.md) applies here too. This page says what is different in this repository.

Do not report a vulnerability in a public issue. Follow the [security policy](SECURITY.md).

## Set up

1. Install Git, Node.js in the version of `.nvmrc`, and [pnpm](https://pnpm.io/installation).
2. Fork the repository, clone your fork, and open its folder.
3. Run `pnpm install`. It also installs the Git hooks, and adds the [shared Git configuration](https://github.com/famiglio/spellbook/tree/main/packages/git-config) to this clone only.
4. Run `pnpm lint+fmt:check`, `pnpm lint:types`, `pnpm test` and `pnpm build`. They end without errors.

## Scripts

| Script                | What it does                                                                                | Changes files |
| --------------------- | ------------------------------------------------------------------------------------------- | ------------- |
| `lint`                | Checks the files with ESLint                                                                | No            |
| `lint:fix`            | Fixes what ESLint can fix                                                                   | Yes           |
| `lint:types`          | Checks the types of `src/`, `tests/` and the configuration files                            | No            |
| `lint:commit`         | Checks the messages of the commits that are not on `origin/main`                            | No            |
| `fmt`                 | Checks the format with Prettier                                                             | No            |
| `fmt:fix`             | Formats the files                                                                           | Yes           |
| `lint+fmt:check`      | Runs `lint` and `fmt`                                                                       | No            |
| `lint+fmt:fix`        | Runs `lint:fix` and `fmt:fix`                                                               | Yes           |
| `test`                | Runs the tests in `tests/` with Vitest                                                      | No            |
| `build`               | Compiles `src/` to `dist/`                                                                  | Yes           |
| `validate:configs`    | Checks the configuration of Lefthook and Renovate. It downloads Renovate, which is large    | No            |
| `note:change`         | Asks what changed for the users, and writes a changeset                                     | Yes           |
| `start:release`       | Starts the release workflow on GitHub, without waiting for Wednesday                        | No            |
| `sync:fix:config:git` | Adds the shared Git configuration to this clone. `pnpm install` runs it                     | Yes           |
| `bump:version`        | Writes the new version and `CHANGELOG.md` from the changesets. The release workflow runs it | Yes           |
| `commit`              | Asks questions, and writes the commit message                                               | No            |

## Git hooks

- Before a commit, ESLint and Prettier fix the staged files.
- Commitlint then checks the commit message.
- After a pull, a merge or a change of branch, pnpm installs the dependencies again if the lock file changed.

## Checks on GitHub

Each pull request runs these checks, most of them with the same scripts as your computer:

| Check               | What it runs                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| Code quality        | `lint`, `lint:types`, `fmt`, `test` and `build`                                                  |
| Configs             | `validate:config:lefthook` and `validate:config:renovate`                                        |
| Dependency security | Socket Firewall Free, which refuses malicious npm packages while pnpm downloads the dependencies |
| PR title            | Commitlint on the title, and `lint:commit`                                                       |
| Workflows           | actionlint and zizmor on the workflows. No script runs them                                      |

The rules in `.github/rulesets/protect-default-branch.json` require all of them except **Dependency security**, which depends on the service of Socket, and allow only a squash merge. To change a rule, change the file in a pull request first. An administrator then applies it on GitHub.

## Release

The versions follow [Semantic Versioning](https://semver.org/), and [Changesets](https://github.com/changesets/changesets) writes them. The package is [`@famiglio/cli`](https://github.com/famiglio/famiglio/pkgs/npm/cli), on GitHub Packages.

1. Every Wednesday at 4:00, Italian time, `release-packages.yml` opens the version pull request, if `main` has changesets. It has the new version and `CHANGELOG.md`. Start it earlier with `pnpm start:release`. While it is open, each push to `main` updates it.
2. Review the version and the changelog, then merge the pull request. This is the approval of the release.
3. The **Tag and release** job creates the `v<version>` tag and the GitHub release.
4. The tag starts `publish-github-packages.yml`, which tests, packs and publishes the package. If it fails, run it again: it skips a version that the registry already has.

The release needs these settings on GitHub, which an administrator makes once:

- The [famiglio-herald](https://github.com/apps/famiglio-herald) app, installed on this repository. It gives the token that opens the pull request and creates the tag.
- A `release` environment that only `main` can use, and a `github-packages` environment that only the `v*` tags can use. They have no secrets.
- The rules in `.github/rulesets/protect-version-tags.json`, so that nobody moves or deletes the tag of a version.
- After the first publish, the package must be public: **Package settings**, then **Change visibility**. It cannot become private again.

## Make a change

- Work on an issue of the [plan](https://github.com/famiglio/famiglio/issues/66), and say in a comment that you work on it.
- When users of `famiglio` will notice the change, add a changeset with `pnpm note:change`. Tests, CI and internal documentation need none.
- Do not edit the agent skills in `.agents/skills/`: they come from other repositories.
- After a change in `templates/`, create a project with the built command, and run the checks of that project:

  ```sh
  pnpm build
  node dist/cli.js create "$(mktemp -d)/my-project"
  ```

- Before you open a pull request, run `pnpm lint+fmt:check`, `pnpm lint:types`, `pnpm test` and `pnpm build`.
