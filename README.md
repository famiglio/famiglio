# famiglio

![famiglio/famiglio: a glowing cyan and violet rat with a star on its chest, next to the name famiglio and the words "The command-line tool of the Famiglio ecosystem."](assets/banner.png)

The command-line tool of the [Famiglio](https://github.com/famiglio) ecosystem, for developers who start and maintain Famiglio projects.

With one command, it will create a repository that is ready to work in: files, standards, shared configurations, agent skills and passing checks. Later, the same tool will show what is missing or old in that repository, and update it.

> [!NOTE]
> The commands only show their help for now: each one comes in a step of the [plan](https://github.com/famiglio/famiglio/issues/21). It is not on npm yet, so build it from this repository.

## Use

From a copy of this repository, after [Set up](#set-up):

```sh
pnpm build
node dist/cli.js --help        # the commands and the options
node dist/cli.js --version     # the version
node dist/cli.js create --help # the options of one command
```

`famiglio` exits with 0 when everything worked, 1 for a problem, and 2 for a wrong use of the command, such as an unknown option. Results go to stdout, and errors to stderr. An error says what failed, why, and what to do next.

Set `NO_COLOR` to turn the colors off, or `FORCE_COLOR` to turn them on without a terminal. Without a terminal, `famiglio` never waits for an answer: it takes the default, or fails and names the option to give.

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
