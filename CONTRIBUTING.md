# Contributing

Thank you for helping. This repository follows the
[Famiglio standards](https://github.com/famiglio/rede): this page is the short
version. People and AI agents follow the same steps.

By taking part, you agree to follow the [code of conduct](CODE_OF_CONDUCT.md).
Report security problems privately, as [SECURITY.md](SECURITY.md) says.

## Set up

You need Git, the [GitHub CLI](https://cli.github.com/), the Node.js version
in [`.nvmrc`](.nvmrc), and pnpm. You should also install the CodeRabbit CLI.
[Development tools](docs/development-tools.md) says how to install each tool,
and lists the scripts. [GitHub apps](docs/github-apps.md) lists the apps that
run on every pull request.

Then run `pnpm install`. It also installs the Git hooks, which lint, format and
spell-check the staged files, and check the commit message.

## Check

Run `pnpm lint+fmt:check` before you push, and `pnpm lint+fmt:fix` to fix
what the tools can fix. Run `pnpm build` and `pnpm test` too. Say which checks
you ran in the pull request, and never write that a check passed when it did
not run.

Run `pnpm validate:configs` when you change the CodeRabbit, Lefthook or Renovate
configuration. Before you rename or remove a CI job, read
[Change a required CI job](README.md#change-a-required-ci-job).

## Start from an issue

Every change starts from a GitHub issue:

- Open an issue with one of the forms: a plan, a task, a bug report or a
  feature request.
- A request of more than one step becomes a **plan**: one issue for each
  step, listed in a plan issue.
- Work on one branch per plan, from an up-to-date `main`, named
  `<type>/<issue>-<slug>`, such as `docs/43-workflow-standards`.

## Commit

- One logical change per commit, with the paths staged by name. Never skip
  the hooks.
- Messages follow [Conventional Commits](https://www.conventionalcommits.org/),
  with the emoji of the type after the colon, such as
  `docs: 📖 add the setup guide`. `pnpm commit` asks the questions and writes
  the message. A Git hook and CI check every message with Commitlint.
- Push after each issue, and tick it in the plan.

## Open a pull request

- Open a draft pull request after the first push. Fill in the template: the
  plan, a `Closes #N` line for each issue, why, what changed, and the checks.
- The title becomes the commit on `main`, so it follows Conventional Commits
  too.
- Mark it ready when its issues are done and the checks pass.
- Pull requests are squash-merged, and only a maintainer merges them, never
  an agent.

## License

By contributing, you agree that your contributions are licensed under the
[MIT License](LICENSE).
