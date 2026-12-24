# famiglio

`famiglio` (`@famiglio/cli`) is the command-line tool of the Famiglio ecosystem. It will create a repository that is ready to work in, and later show what is missing or old in it, and update it. It downloads, combines and runs what the other Famiglio repositories publish: [rede](https://github.com/famiglio/rede), [spellbook](https://github.com/famiglio/spellbook), [rites](https://github.com/famiglio/rites) and [cantrips](https://github.com/famiglio/cantrips).

The work follows the plan in [#21](https://github.com/famiglio/famiglio/issues/21). Only `create`, with the `base` template, `add` and `doctor` work for now: `update` only shows its help. `src/core/` holds what every command uses: the arguments, the errors and exit codes, the output, the questions, the programs that it starts, the settings and the safe paths. Use them, so that each command follows the same rules.

Write the code in small files:

- One function in each file, with the same name: `readRecord` is in `read-record.ts`. The types and the constants that only it needs stay with it.
- One folder for each command and subcommand, such as `src/commands/add/plugin/`. Its `index.ts` is the entry point, with the real code.
- No barrels, which are files that only export other files: import from the file that defines the code.
- A comment before each step of a longer function, which says what the step is for.

`templates/` holds the files that `create` writes, and npm publishes them with the package. `{{name}}`, `{{description}}`, `{{owner}}`, `{{author}}` and `{{year}}` take the values of the project. `.gitignore` is called `_gitignore` there, because npm leaves `.gitignore` out of a package. The `AGENTS.md` of a template is for the new project, and not for this repository.

The configurations of the tools come from the `@famiglio/*` packages of spellbook: change a shared rule there, and not here.

## Commands

- Install: `pnpm install`
- Check the code and the format: `pnpm lint+fmt:check`
- Fix the code and the format: `pnpm lint+fmt:fix`
- Check the types: `pnpm lint:types`
- Run the tests: `pnpm test`
- Build: `pnpm build`
- Check the configuration files: `pnpm validate:configs`

Do not run `pnpm commit`: it waits for a person. Write the message with `git commit -m`.

## Agent skills

`.agents/skills/` has the skills of rede, rites, spellbook and cantrips, installed with the [`skills`](https://www.npmjs.com/package/skills) command and recorded in `skills-lock.json`. Do not edit them: update them with `npx skills update`. Claude Code gets the rede skills from the rede plugin, so `.claude/skills/` links only the others.
