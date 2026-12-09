# Documentation

How `famiglio/starter-node-cli` is set up, and why it works that way. The [README](../README.md) covers creating a repository from the template and running its checks.

> [!WARNING]
> The files in [`standards/`](standards/README.md) are pulled unchanged from [`famiglio/rede`](https://github.com/famiglio/rede) (AG-7). Never edit those copies directly: record any local departure in `docs/standards/<id>.local.md` or in an ADR (AG-8), and update the copies by re-running the `adopt-famiglio` skill.

## Guides

- [Development tools](development-tools.md): the tools to install on your machine, and the scripts that run them.
- [GitHub apps](github-apps.md): the apps that run on every pull request, and how a person installs them.

## Standards

- [Standards](standards/README.md): the adopted Famiglio standards that every project built from this template follows.

## Decision records

The decisions that are hard to reverse (DOC-6). An accepted decision is never rewritten: a new ADR supersedes it (DOC-8).

| ADR                                                  | Decision                                              | Status   |
| ---------------------------------------------------- | ----------------------------------------------------- | -------- |
| [0001](adr/0001-build-a-language-neutral-starter.md) | Build famiglio/starter as a language-neutral template | Accepted |

Write a new ADR with the `write-adr` skill, and add it to this table.
