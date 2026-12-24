---
name: publish-package
description: Prepares a package so that GitHub Actions publishes it to npm or PyPI, with no stored token, after a person approves, and checks what is inside the package and what arrived. Use when the user asks to publish a package to npm or PyPI, to set up the publishing, trusted publishing or provenance, to see which files a package has, or when a publish fails. Not for choosing the version or writing the changelog, or for putting a website online.
license: MIT
compatibility: Needs Git, the GitHub CLI (gh) and the package manager of the project.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**) Read(/${CLAUDE_PLUGIN_ROOT}/skills/publish-package/assets/**)
---

# Publish a package

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the standards `releases` and `workflows` in full. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. See what would be published, and what is on the registry now:

   ```sh
   cat package.json
   npm view my-package version dist-tags
   git tag --list 'v*' --sort=-v:refname | head -3
   git ls-files .github/workflows
   ```

   - If `package.json` has `"private": true`, the project is not for a registry: ask before you go on.
   - If the version is on the registry already, there is nothing to publish: the next version comes first.
   - If the name belongs to someone else, stop, and tell the user.

4. Check the information of the package: the name, the description, the license, the files and what it exports. `repository` must be the address of the GitHub repository, written exactly, or npm refuses the package.

5. Build it, and read the whole list of its files:

   ```sh
   pnpm pack --dry-run
   uv build && tar -tzf dist/*.tar.gz && python3 -m zipfile --list dist/*.whl
   ```

   Look for what must not be there: `.env` files, keys, tests, reports, private notes. Look for what is missing too: the built files that `exports` names, the types, the license. Correct `files` in `package.json`, and not the list of what to leave out.

6. Try the package as a user: create it, install it in an empty temporary folder, and use it once. What works in the repository can fail there.

   ```sh
   pnpm pack --pack-destination "$(mktemp -d)"
   ```

7. Write the workflow from the [template for npm](assets/publish-npm.yml) or the [template for PyPI](assets/publish-pypi.yml), or correct the one that exists. Publishing has its own file. For each action, find the commit of its last version, and never write a SHA from memory:

   ```sh
   gh api repos/actions/checkout/releases/latest --jq .tag_name
   gh api repos/actions/checkout/commits/v7.0.1 --jq .sha
   ```

   If the old workflow has a token, such as `NPM_TOKEN`, take it out only after the new way has worked once. Then the user deletes the token, on the registry too.

8. Give the user the list of what to do by hand, because you must not do it for them:
   - **GitHub:** create the environment, `npm` or `pypi`, with a person who approves, and only for tags with the form `v*`.
   - **npm:** in the settings of the package, add a trusted publisher for GitHub Actions, with the owner, the repository, the name of the workflow file without its folder, the environment, and `npm publish` in the allowed actions. npm does not check these values when you save them. The configuration expires if nothing is published within two days, so do it just before the release.
   - **PyPI:** add the same trusted publisher in the settings of the project.
   - **The first version:** if the registry wants the package to exist first, a person publishes it once by hand, from their computer. The standard allows it only for that one.
   - **After the first publish that works:** on npm, choose to ask for two-factor authentication and to refuse tokens.

9. Stop here. Do not create or push the tag, do not approve the environment, and do not run `npm publish`, `pnpm publish` or `uv publish` without `--dry-run`, also if you are signed in. A person does it: a version that is published cannot be taken back.

10. After the user says that it is published, check what arrived, and not only that the run is green:

    ```sh
    gh run list --workflow publish-npm.yml --limit 1
    npm view my-package version dist-tags dist.attestations
    ```

    The version is the one of the tag, a version that is not final is not `latest`, the provenance is there if the repository is public, and the package installs in an empty folder. If it is wrong, publish a new version, and never move the tag.

11. If a publish fails, read the log of the run first. An error about the authentication often means that the repository, the name of the file or the environment is not the same on the registry. Do not go back to a stored token.

12. Tell the user what is ready, what they still have to do and in which order, and what nobody has tried yet.
