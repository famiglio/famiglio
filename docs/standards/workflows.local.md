# Workflows in this project

These are the changes to [Workflows](workflows.md) for this repository. They win where the two differ.

## `protected-deploys`

`publish-github-packages.yml` publishes each release without asking a person for approval. It still has its own workflow and its own environment, `github-packages`, which only the `v*` tags can use.

**Why:** a person already approves each release: they review and merge the version pull request, and only that merge creates the tag.
