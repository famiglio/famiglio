# Releases in this project

These are the changes to [Releases](releases.md) for this repository. They win where the two differ.

## `publish-from-ci`

The package goes to the npm registry of GitHub Packages, and not to npmjs.com. That registry has no trusted publishing and no provenance of npm. CI publishes with the `GITHUB_TOKEN` of the job, which ends with the job, and `actions/attest` saves where the tarball comes from.

**Why:** we cannot publish to npmjs.com for now, and this keeps what the rule asks for: no stored token, and an origin that users can check with `gh attestation verify`.

## `read-package-contents`

The **Check the package** job lists the files of the package, but nobody has to read them before the publish. Read the list of `npm pack --dry-run` in each pull request that changes `files` in `package.json`, or adds a folder to the package.

**Why:** the publish is automatic, so the review of the pull request is the last moment to see a wrong file.
