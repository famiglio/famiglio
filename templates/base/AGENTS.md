# {{name}}

{{description}}

Node.js and pnpm run the tools that check the whole repository. The configurations of the tools come from the `@famiglio/*` packages of [Famiglio Spellbook](https://github.com/famiglio/spellbook).

## Commands

- Install: `pnpm install`
- Check the code and the format: `pnpm lint+fmt:check`
- Fix the code and the format: `pnpm lint+fmt:fix`
- Check the types: `pnpm lint:types`
- Check the configuration files: `pnpm validate:configs`

There are no tests yet. Do not run `pnpm commit`: it waits for a person. Write the message with `git commit -m`.

## Rules

- Work on a branch, never on `main`, and open a pull request.
- Write commit messages and pull request titles as [Conventional Commits](https://www.conventionalcommits.org/), such as `docs: add a setup guide`.
- Never commit or print secrets.
- Do not edit the files in `.config/famiglio/`: the `famiglio` command writes them.
