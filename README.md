# famiglio

The command-line tool of the [Famiglio](https://github.com/famiglio) ecosystem, for developers who start and maintain Famiglio projects.

With one command, it will create a repository that is ready to work in: files, standards, shared configurations, agent skills and passing checks. Later, the same tool will show what is missing or old in that repository, and update it.

> [!NOTE]
> The CLI has no commands yet. The [plan](https://github.com/famiglio/famiglio/issues/21) lists the steps.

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
