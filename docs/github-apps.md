# GitHub apps

The GitHub apps that `famiglio/famiglio` relies on. [Development tools](development-tools.md) lists the tools to install on your machine. The apps described here run on GitHub, for every pull request.

Each app is required, or recommended, by the standard that covers its topic. That standard holds the rule. This page lists the apps in one place, so a new maintainer knows what to install.

## Apps

| App                                                        | What it does                                                                       | Requirement | Configuration                                         |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------- |
| [CodeRabbit](https://github.com/apps/coderabbitai)         | Reviews each pull request against the standards and the ADRs                       | PR-13       | [`.coderabbit.yaml`](../.coderabbit.yaml)             |
| [Renovate](https://github.com/apps/renovate)               | Opens the weekly pull requests that update the dependencies and the pinned actions | DP-9        | [`.github/renovate.json5`](../.github/renovate.json5) |
| [Socket Security](https://github.com/apps/socket-security) | Comments on the dependency changes of a pull request, and flags malware and risks  | DP-15       | None                                                  |
| [changeset-bot](https://github.com/apps/changeset-bot)     | Comments on a pull request that has no changeset                                   | RL-16       | None                                                  |

The famiglio organization has these apps installed for all its repositories.

This repository has no changesets, because the package is private and not published. Ignore the "No Changeset found" comment of changeset-bot.

## Install an app

A person installs an app, never an agent (AG-10). Open the app's page, choose **Install** or **Configure**, and give it access to the repository or to every repository of the organization. Then set it up, or use it, with the skill of its standard:

| App             | Skill                 |
| --------------- | --------------------- |
| CodeRabbit      | `review-pull-request` |
| Renovate        | `configure-renovate`  |
| Socket Security | `update-dependencies` |

## Check the apps

An owner of the organization can list the apps installed on it:

```sh
gh api orgs/famiglio/installations --paginate --jq '.installations[] | [.app_slug, .repository_selection] | @tsv'
```

`all` means that the app can access every repository. With `selected`, check the repository in the app's settings. Anyone with admin access to the repository can see its apps in the repository settings, under **GitHub Apps**.
