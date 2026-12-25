# {{name}}

{{description}}

A Node.js project in TypeScript. Node.js runs the files of `src/` as they are, without a build, so use only syntax that disappears with the types. The test of a file is next to it, such as `src/greet.test.ts`. The configurations of the tools come from the `@famiglio/*` packages of [Famiglio Spellbook](https://github.com/famiglio/spellbook).

## Commands

- Install: `pnpm install`
- Check the code and the format: `pnpm lint+fmt:check`
- Fix the code and the format: `pnpm lint+fmt:fix`
- Check the types: `pnpm lint:types`
- Run the tests: `pnpm test`
- Check the configuration files: `pnpm validate:configs`

Do not run `pnpm commit`: it waits for a person. Write the message with `git commit -m`.

## Rules

- Work on a branch, never on `main`, and open a pull request.
- Write commit messages and pull request titles as [Conventional Commits](https://www.conventionalcommits.org/), such as `docs: add a setup guide`.
- Never commit or print secrets.
- Do not edit the files in `.config/famiglio/`: the `famiglio` command writes them.
