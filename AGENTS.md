# famiglio

`famiglio` (`@famiglio/cli`) is the command-line tool of the Famiglio ecosystem. It will create a repository that is ready to work in, and later show what is missing or old in it, and update it. It downloads, combines and runs what the other Famiglio repositories publish: [rede](https://github.com/famiglio/rede), [spellbook](https://github.com/famiglio/spellbook), [rites](https://github.com/famiglio/rites) and [cantrips](https://github.com/famiglio/cantrips).

The work follows the plan in [#21](https://github.com/famiglio/famiglio/issues/21). The commands only show their help for now. `src/core/` holds what every command uses: the arguments, the errors and exit codes, the output, the questions, the programs that it starts, the settings and the safe paths. Use them, so that each command follows the same rules.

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
