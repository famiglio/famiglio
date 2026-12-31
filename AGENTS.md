# famiglio

`famiglio` is the command-line tool of the Famiglio ecosystem. It creates a repository that is ready to work in, shows what is missing or old in it, and updates it. It downloads, combines and runs what the other Famiglio repositories publish: [rede](https://github.com/famiglio/rede), [spellbook](https://github.com/famiglio/spellbook), [rites](https://github.com/famiglio/rites) and [cantrips](https://github.com/famiglio/cantrips).

The work follows the plan in [#21](https://github.com/famiglio/famiglio/issues/21). `create`, with the `base`, `node`, `monorepo`, `nextjs`, `nextjs-monorepo` and `python` templates, `add`, `doctor` and `update` work. `src/core/` holds what every command uses: the arguments, the errors and exit codes, the output, the questions, the programs that it starts, the settings and the safe paths. Use them, so that each command follows the same rules.

Write the code in small files, as the [code structure](docs/standards/code-structure.md) standard says. Each command and subcommand has its own folder, such as `src/commands/add/plugin/`, and its `index.ts` is the entry point, with the real code.

`templates/` holds the files that `create` writes, and npm publishes them with the package. Every template goes on top of `base`: its `package.json` has only what it adds, and any other file replaces the one of `base`. `nextjs-monorepo` goes on top of `monorepo`, which goes on top of `base`: `src/core/template/template-layers.ts` says so. When only a few lines differ, do not copy the file: put a place in the one of `base`, such as `{{place:about}}`, and the text for it in the `_places.json` of each template. The texts of `base` are for every template that does not have its own. A place only takes text: without one, it leaves nothing. `{{name}}`, `{{description}}`, `{{owner}}`, `{{author}}` and `{{year}}` take the values of the project. `.gitignore` is called `_gitignore` there, because npm leaves `.gitignore` out of a package. The `AGENTS.md` of a template is for the new project, and not for this repository.

`add config` copies the files from the `assets/` folder of the installed `@famiglio/*` packages, and `src/core/configs/configs.ts` lists them. `templates/` has its own files for `create`.

The configurations of the tools come from the `@famiglio/*` packages of spellbook: change a shared rule there, and not here.

## Commands

- Install: `pnpm install`
- Check the code and the format: `pnpm lint+fmt:check`
- Fix the code and the format: `pnpm lint+fmt:fix`
- Check the types: `pnpm lint:types`
- Run the tests: `pnpm test`
- Build: `pnpm build`
- Check the configuration files: `pnpm validate:configs`

When users will notice a change, add a changeset: a file such as `.changeset/<slug>.md`, as [its README](.changeset/README.md) shows. `pnpm note:change` asks questions, so it waits for a person. Never edit the version or `CHANGELOG.md` by hand. The package is `@famiglio/cli`, and the command is `famiglio`.

Do not run `pnpm commit`: it waits for a person. Write the message with `git commit -m`.

## Agent skills

`.agents/skills/` has the skills of rede, rites, spellbook and cantrips, installed with the [`skills`](https://www.npmjs.com/package/skills) command and recorded in `skills-lock.json`. Do not edit them: update them with `npx skills update`. Claude Code gets the rede skills from the rede plugin, so `.claude/skills/` links only the others.

## Standards

Read the standard that covers your work. If `docs/standards/` also has a `<standard>.local.md` file, read it too: it has the changes of this project, and wins.

- [AI agents](docs/standards/ai-agents.md), from rede 0.39.0
- [Branch protection](docs/standards/branch-protection.md), from rede 0.39.0
- [Code structure](docs/standards/code-structure.md), from rede 0.39.0
- [Commit messages](docs/standards/commit-messages.md), from rede 0.39.0
- [Dependencies](docs/standards/dependencies.md), from rede 0.39.0
- [Development environment](docs/standards/development-environment.md), from rede 0.39.0
- [Documentation](docs/standards/documentation.md), from rede 0.39.0
- [Error handling](docs/standards/error-handling.md), from rede 0.39.0
- [File names](docs/standards/filenames.md), from rede 0.39.0
- [Git commits](docs/standards/git-commits.md), from rede 0.39.0
- [Input validation](docs/standards/input-validation.md), from rede 0.39.0
- [JavaScript](docs/standards/javascript.md), from rede 0.39.0
- [Node.js](docs/standards/nodejs.md), from rede 0.39.0
- [package.json](docs/standards/packagejson.md), from rede 0.39.0
- [Planning](docs/standards/planning.md), from rede 0.39.0
- [Pull requests](docs/standards/pull-requests.md), from rede 0.39.0
- [Quality checks](docs/standards/quality-checks.md), from rede 0.39.0
- [Releases](docs/standards/releases.md), from rede 0.39.0
- [Repository](docs/standards/repository.md), from rede 0.39.0
- [Runtime configuration](docs/standards/runtime-configuration.md), from rede 0.39.0
- [Scripts](docs/standards/scripts.md), from rede 0.39.0
- [Secrets](docs/standards/secrets.md), from rede 0.39.0
- [Testing](docs/standards/testing.md), from rede 0.39.0
- [TypeScript](docs/standards/typescript.md), from rede 0.39.0
- [Vulnerabilities](docs/standards/vulnerabilities.md), from rede 0.39.0
- [Work on an issue](docs/standards/work-on-issue.md), from rede 0.39.0
- [Workflows](docs/standards/workflows.md), from rede 0.39.0
