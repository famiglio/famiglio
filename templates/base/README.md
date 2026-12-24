# {{name}}

{{description}}

## Contents

- [Set up](#set-up)
- [License](#license)

## Set up

1. Install Git, Node.js in the version of [`.nvmrc`](.nvmrc), and [pnpm](https://pnpm.io/installation). They run the checks of the repository, in any language.
2. Run `pnpm install`. It also installs the Git hooks.
3. Check that everything works:

   ```sh
   pnpm lint+fmt:check
   pnpm lint:types
   ```

[CONTRIBUTING.md](CONTRIBUTING.md) explains the scripts, the Git hooks and the checks on GitHub.

## License

[MIT](LICENSE)
