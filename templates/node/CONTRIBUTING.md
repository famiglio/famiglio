# Contribute to {{name}}

Thank you for your help. Do not report a vulnerability in a public issue. Follow the [security policy](SECURITY.md).

## Set up

1. Install Git, Node.js in the version of `.nvmrc`, and [pnpm](https://pnpm.io/installation).
2. Clone the repository, or your fork of it, and open its folder.
3. Run `pnpm install`. It also installs the Git hooks, and adds the [shared Git configuration](https://github.com/famiglio/spellbook/tree/main/packages/git-config) to this clone only.
4. Run `pnpm lint+fmt:check`, `pnpm lint:types` and `pnpm test`. They end without errors.

## Scripts

| Script                | What it does                                                                             | Changes files |
| --------------------- | ---------------------------------------------------------------------------------------- | ------------- |
| `lint`                | Checks the files with ESLint                                                             | No            |
| `lint:fix`            | Fixes what ESLint can fix                                                                | Yes           |
| `lint:types`          | Checks the types in `src/`, `scripts/` and the configuration files                       | No            |
| `lint:commit`         | Checks the messages of the commits that are not on `origin/main`                         | No            |
| `fmt`                 | Checks the format with Prettier                                                          | No            |
| `fmt:fix`             | Formats the files                                                                        | Yes           |
| `lint+fmt:check`      | Runs `lint` and `fmt`                                                                    | No            |
| `lint+fmt:fix`        | Runs `lint:fix` and `fmt:fix`                                                            | Yes           |
| `test`                | Runs the tests in `src/` and `scripts/` with Vitest                                      | No            |
| `validate:configs`    | Checks the configuration of Lefthook and Renovate. It downloads Renovate, which is large | No            |
| `sync:fix:config:git` | Adds the shared Git configuration to this clone. `pnpm install` runs it                  | Yes           |
| `sync:version`        | Checks if Node.js and pnpm are at the latest version                                     | No            |
| `sync:fix:version`    | Updates the versions of Node.js and pnpm                                                 | Yes           |
| `commit`              | Asks questions, and writes the commit message                                            | No            |

There is no build: Node.js runs the TypeScript files as they are.

## Git hooks

- Before a commit, ESLint and Prettier fix the staged files.
- Commitlint then checks the commit message.
- After a pull, a merge or a change of branch, pnpm installs the dependencies again if the lock file changed.

## Checks on GitHub

Each pull request runs these checks, most of them with the same scripts as your computer:

| Check        | What it runs                                                |
| ------------ | ----------------------------------------------------------- |
| Code quality | `lint`, `lint:types`, `fmt` and `test`                      |
| Configs      | `validate:config:lefthook` and `validate:config:renovate`   |
| PR title     | Commitlint on the title, and `lint:commit`                  |
| Workflows    | actionlint and zizmor on the workflows. No script runs them |

The rules in `.github/rulesets/protect-default-branch.json` require the four checks, and allow only a squash merge. To change a rule, change the file in a pull request first. An administrator then applies it on GitHub.

## Make a change

- Work on a branch, and open a pull request to `main`. Its title becomes the commit message, so write it as a [Conventional Commit](https://www.conventionalcommits.org/).
- Before you open a pull request, run `pnpm lint+fmt:check`, `pnpm lint:types` and `pnpm test`.

## Set up GitHub

Git does not carry the settings of GitHub, so an administrator applies them once.

1. In the settings of the repository, under the security section, turn on the private reports of vulnerabilities. The security policy and the issue forms link to them.
2. Allow only squash merges, with the title of the pull request, and delete a branch after its merge:

   ```sh
   gh api --method PATCH "repos/{owner}/{repo}" \
     -F allow_squash_merge=true \
     -F allow_merge_commit=false \
     -F allow_rebase_merge=false \
     -F delete_branch_on_merge=true \
     -f squash_merge_commit_title=PR_TITLE \
     -f squash_merge_commit_message=COMMIT_MESSAGES
   ```

3. Protect `main`, after the checks have run on a first pull request:

   ```sh
   gh api --method POST "repos/{owner}/{repo}/rulesets" --input .github/rulesets/protect-default-branch.json
   ```
