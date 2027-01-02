# famiglio

![famiglio/famiglio: a glowing cyan and violet rat with a star on its chest, next to the name famiglio and the words "The command-line tool of the Famiglio ecosystem."](assets/banner.png)

The command-line tool of the [Famiglio](https://github.com/famiglio) ecosystem, for developers who start and maintain Famiglio projects.

With one command, it creates a repository that is ready to work in: files, standards, shared configurations, agent skills and passing checks. The same tool shows what is missing or old in that repository, and updates it.

> [!NOTE]
> `famiglio` is on GitHub Packages, and not on npmjs.com yet, so npm needs a token of GitHub to install it.

## Contents

- [Use](#use)
  - [Install](#install)
  - [Create a project](#create-a-project)
  - [Add the standards](#add-the-standards)
  - [Add the plugin](#add-the-plugin)
  - [Add the skills](#add-the-skills)
  - [Check the project](#check-the-project)
- [Set up](#set-up)
- [License](#license)

## Use

### Install

You need Node.js 26 or later. GitHub Packages asks for a token, even for a public package:

1. Create a [personal access token (classic)](https://github.com/settings/tokens/new?scopes=read:packages) with only the `read:packages` scope.
2. Log in with your GitHub username, and the token as the password:

   ```sh
   npm login --auth-type=legacy --registry=https://npm.pkg.github.com
   ```

3. Install the command:

   ```sh
   npm install --global --@famiglio:registry=https://npm.pkg.github.com @famiglio/cli
   ```

Do not save `@famiglio:registry` in an `.npmrc` file: the other `@famiglio/*` packages are on npmjs.com, and npm would not find them.

```sh
famiglio --help        # the commands and the options
famiglio --version     # the version
famiglio create --help # the options of one command
```

To run it from a copy of this repository, use `node dist/cli.js` in place of `famiglio`, after [Set up](#set-up).

### Create a project

```sh
famiglio create ../my-project
```

It writes the basic files of a repository in a new or empty folder, adds the [standards of rede](https://github.com/famiglio/rede/tree/main/standards) that every project needs and the agent skills of the tools that it uses, installs the tools that check the files, and makes the first commit. It needs Git, with your name and email, pnpm, and npx, which comes with Node.js. The `python` template also needs [uv](https://docs.astral.sh/uv/getting-started/installation/).

| Template          | What it is for                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `base`            | A repository in any language: Node.js and pnpm only run the checks                                                                          |
| `node`            | A Node.js project in TypeScript, with Vitest and the standards for Node.js. Its checks must pass before the first commit                    |
| `monorepo`        | Several apps and packages in Node.js and TypeScript, with a pnpm workspace and Turborepo. Its checks must pass too                          |
| `nextjs`          | A Next.js app in TypeScript, with the App Router and Vitest. Its checks, with the build, must pass too                                      |
| `nextjs-monorepo` | The `monorepo` template with a Next.js app in `apps/web/`, which uses the package of the example. Its checks, with the build, must pass too |
| `python`          | A Python project, with uv, Ruff, mypy and pytest. Its checks must pass too                                                                  |

| Option                 | What it sets                                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `--owner <owner>`      | The GitHub user or organization. Without it, `famiglio` asks, or takes your user in `gh`                 |
| `--description <text>` | What the project is, in one line                                                                         |
| `--template <name>`    | The template: `base`, `node`, `monorepo`, `nextjs`, `nextjs-monorepo` or `python`. Without it, `base`    |
| `--no-standards`       | Does not add the standards of rede                                                                       |
| `--skills <names>`     | The [agent skills](#add-the-skills) to add, such as `rites,cantrips`, or `none`. Without it, all of them |
| `--no-install`         | Does not install the tools. Run `pnpm install` later                                                     |
| `--github <access>`    | Also creates the repository on GitHub, `private` or `public`, and pushes the first commit                |
| `--yes`                | Takes every default, and asks nothing                                                                    |

`famiglio` asks for what is missing in a terminal. In a list, move with the arrow keys, and choose with Enter. Ctrl+C stops the command. The new project keeps a record of the files that `famiglio` wrote in `.config/famiglio/famiglio.json`. Its `CONTRIBUTING.md` says which settings to apply on GitHub.

With `--github`, or when you choose it in a terminal, `famiglio` creates the repository with [`gh`](https://cli.github.com), which must be logged in. It changes no settings on GitHub. If you choose `public` in a terminal, it asks you to confirm. Before it writes anything, it stops if the repository exists, or if you cannot create repositories for that owner.

The creation can still fail after the first commit, for example when an organization allows only private or only public repositories: `famiglio` cannot check that before. The project then stays on your computer, and the error says how to continue.

`famiglio` exits with 0 when everything worked, 1 for a problem, and 2 for a wrong use of the command, such as an unknown option. Results go to stdout, and errors to stderr. An error says what failed, why, and what to do next.

In a terminal, `famiglio` starts with a header. It goes to stderr, and never into a pipe or a file. While a slow step runs, it shows the time that has passed and the last line of the program that it started, but not in CI.

Set `NO_COLOR` to turn the colors off, or `FORCE_COLOR` to turn them on without a terminal. Without a terminal, `famiglio` never waits for an answer: it takes the default, or fails and names the option to give.

### Add the standards

In a project in Git:

```sh
famiglio add standards                     # shows the list, and asks
famiglio add standards git-commits secrets # by name
famiglio add standards --for node          # the ones for a kind of project, and for all
```

It copies the standards of the latest version of rede to `docs/standards/`, lists them in `AGENTS.md`, and records the version and a hash of each file in `.config/famiglio/rede.json`. Run it again to update them.

Do not edit the copies: write the changes of your project in `docs/standards/<standard>.local.md`, which `famiglio` never touches. It keeps a copy that somebody edited, and exits with 1. `--force` replaces it.

### Add the plugin

The plugin gives [Claude Code](https://code.claude.com/docs/en/setup) the standards and the skills of rede. You need `claude` on your computer:

```sh
famiglio add plugin                 # asks where to install it
famiglio add plugin --scope project # in this project, for everyone who works on it
famiglio add plugin --scope user    # for you, in all your projects
```

In a project, it adds the plugin to `.claude/settings.json` and keeps your other settings. Commit the file, so that everyone gets the plugin when they [trust the project](https://code.claude.com/docs/en/settings) in Claude Code.

### Add the skills

The skills teach the agents to use [rites](https://github.com/famiglio/rites), [cantrips](https://github.com/famiglio/cantrips) and [spellbook](https://github.com/famiglio/spellbook):

```sh
famiglio add skills                # shows the list, and asks
famiglio add skills rites cantrips # by name
```

It runs the [`skills`](https://www.npmjs.com/package/skills) program with `npx`. The skills go to `.agents/skills/`, with links in `.claude/skills/` for Claude Code, and `skills-lock.json` is their record. Run it again to update them. It asks before it replaces a skill that you edited. Without a terminal, it keeps that skill and exits with 1. `--force` replaces it.

`skills` has its own telemetry. Set `DISABLE_TELEMETRY=1` or `DO_NOT_TRACK=1` to turn it off: `famiglio` passes your environment on.

### Add the configurations

The configurations of the tools come from the packages of [spellbook](https://github.com/famiglio/spellbook):

```sh
famiglio add config                 # shows the list, and asks
famiglio add config eslint prettier # by name
```

It installs with pnpm the packages that `package.json` does not have, and copies their files to the project. It does not add scripts to `package.json`.

| Name         | Files                                                                                 |
| ------------ | ------------------------------------------------------------------------------------- |
| `commitlint` | `commitlint.config.mjs`                                                               |
| `cspell`     | `.config/cspell.yaml`, and an empty `.config/cspell/project-words.txt` for your words |
| `czg`        | `cz.config.mjs`                                                                       |
| `editor`     | `.editorconfig`, `.vscode/extensions.json`, `.vscode/settings.json`                   |
| `eslint`     | `eslint.config.mjs`                                                                   |
| `git`        | `.gitattributes`, `.gitignore`                                                        |
| `prettier`   | `prettier.config.mjs`, `.prettierignore`                                              |
| `typescript` | `tsconfig.json`, and `tests/tsconfig.json` when the project has `tests/`              |

When a file exists with another text, it shows the difference and asks whether to replace it. Without a terminal it keeps the file, and exits with 1. `--force` replaces it.

It records a hash of each file that it wrote in `.config/famiglio/spellbook.json`. `famiglio doctor` and `famiglio update` look only at these files.

### Check the project

```sh
famiglio doctor        # for a person
famiglio doctor --json # for scripts and agents
```

It shows what is missing, old or edited, with the command that fixes it, and changes nothing. It exits with 0 when all is well, and with 1 when it finds a problem or cannot run a check. It looks at:

- the standards in `docs/standards/`, compared with the latest rede,
- the agent skills, with `npx skills check`,
- the files of `famiglio add config`, compared with the installed packages of spellbook,
- the plugin of rede for Claude Code, in the project or in your own settings,
- the versions of Node.js and pnpm, with [rites](https://github.com/famiglio/rites), when the project has it.

The JSON has a `version`, which changes only when a script that reads it could break, `ok`, and `findings`. Each finding has:

| Key       | Value                                                                                                |
| --------- | ---------------------------------------------------------------------------------------------------- |
| `part`    | `standards`, `skills`, `config`, `plugin` or `versions`                                              |
| `name`    | The standard, the skill or the tool, or `null` for the whole part                                    |
| `status`  | `ok`, `missing`, `old`, `edited`, `removed` from its repository, `off`, or `unknown` without a check |
| `message` | What it found                                                                                        |
| `fix`     | The command or the action that fixes it, or `null`                                                   |

### Update the project

```sh
famiglio update           # everything
famiglio update standards # only one part
famiglio update --dry-run # only show what would change
```

It updates what `famiglio doctor` finds old, and only what the project already has:

- `standards`: the ones in `docs/standards/`. It never touches the `*.local.md` files.
- `skills`: the agent skills of the Famiglio repositories. Update the skills of others with `npx skills update`.
- `config`: the files of `famiglio add config`. It also puts back the ones that are missing. Their text comes from the installed packages, so update these first.
- `versions`: Node.js and pnpm, with [rites](https://github.com/famiglio/rites), when the project has it.

It keeps a standard, a skill or a configuration that somebody edited, says so, and exits with 1. `--force` replaces it. It does not update the packages of the project, or the plugin of rede, which Claude Code updates.

## Set up

1. Install Git, Node.js in the version of [`.nvmrc`](.nvmrc), and [pnpm](https://pnpm.io/installation).
2. Run `pnpm install`.
3. Check that everything works:

   ```sh
   pnpm lint+fmt:check
   pnpm lint:types
   pnpm test
   pnpm build
   ```

[CONTRIBUTING.md](CONTRIBUTING.md) explains the scripts, the Git hooks and the checks on GitHub.

## License

[MIT](LICENSE)
