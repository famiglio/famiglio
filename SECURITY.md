# Security Policy

This policy applies to this repository and takes precedence over the [Famiglio organization policy](https://github.com/famiglio/.github/blob/main/SECURITY.md).

## Supported versions

Only the `main` branch receives security fixes.

## Report a vulnerability

**Do not open a public issue, discussion, or pull request for a security vulnerability.**

Report it privately in one of these ways:

1. **GitHub private vulnerability reporting (preferred).** Open the [**Security** tab](https://github.com/famiglio/famiglio/security) of this repository and select **Report a vulnerability**.
2. **Email.** Write to <info@dcdavidev.me> with the subject `[SECURITY] famiglio: <short summary>`.

Include as much of the following as you can:

- The affected command or file, and the commit
- The type of issue, for example arbitrary command execution or a dependency with a known vulnerability
- Steps to reproduce it, or the configuration that shows it
- The impact: what an attacker could do with it, and in which conditions
- Any fix or mitigation you suggest

## What happens next

- We acknowledge your report within **3 business days**.
- We confirm or reject the issue and share our assessment within **10 business days**.
- We keep you updated while we work on a fix, and agree on a disclosure date with you.
- We merge the fix into `main` and publish a GitHub security advisory. We credit you in the advisory unless you ask us not to.

Please give us a reasonable time to release a fix before you disclose the issue publicly.

## Scope

famiglio is a command-line tool that runs on developer machines. It downloads standards from GitHub, writes configuration files, and installs packages with the package manager of the repository it runs in.

In scope:

- Code in this repository that runs unexpected commands, or reads or writes unexpected files, such as files outside the repository it runs in
- A dependency with a known vulnerability that affects how famiglio uses it
- The configuration and the GitHub Actions workflows in this repository

Out of scope:

- Problems in the tools and packages that famiglio configures. Report those to their projects.
- Vulnerabilities in third-party dependencies that already have a public advisory. Report those upstream; we update dependencies regularly.
- Issues that need a compromised machine or a malicious local configuration to exploit

## Leaked secrets

If you find a secret in this repository or its history, report it the same way. We revoke and rotate it first, then remove it.
