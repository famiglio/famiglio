# Documentation

How `famiglio/famiglio` is set up, and why it works that way. The [README](../README.md) covers using the CLI and running the checks.

> [!WARNING]
> The files in [`standards/`](standards/README.md) are pulled unchanged from [`famiglio/rede`](https://github.com/famiglio/rede) (AG-7). Never edit those copies directly: record any local departure in `docs/standards/<id>.local.md` or in an ADR (AG-8), and update the copies with `pnpm dev adopt standards`.

## Guides

- [Development tools](development-tools.md): the tools to install on your machine, and the scripts that run them.
- [GitHub apps](github-apps.md): the apps that run on every pull request, and how a person installs them.

## Standards

- [Standards](standards/README.md): the adopted Famiglio standards that this project follows.

## Decision records

The decisions that are hard to reverse (DOC-6). An accepted decision is never rewritten: a new ADR supersedes it (DOC-8).

| ADR                                                  | Decision                                              | Status   |
| ---------------------------------------------------- | ----------------------------------------------------- | -------- |
| [0001](adr/0001-build-a-language-neutral-starter.md) | Build famiglio/starter as a language-neutral template | Accepted |

ADR 0001 comes from the starter template that this repository was created from. It records a decision about that template, not about the CLI.

Write a new ADR with the `write-adr` skill, and add it to this table.
