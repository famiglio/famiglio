---
name: prepare-release
description: Turns the changes since the last release into a version number and a changelog that users understand, in a pull request, with Changesets or commitizen. Use when the user asks to prepare, cut or plan a release, to bump the version, to write the changelog or a changeset, or asks which version comes next or if a change is breaking. Not for sending a package to npm or PyPI.
license: MIT
compatibility: Needs Git and the release tool of the project.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Prepare a release

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `releases` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/releases.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/releases.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/releases.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Find how the project releases, in its instructions and its files:

   ```sh
   git ls-files | grep -iE '(^|/)(changeset|\.changeset/config)|CHANGELOG|release|\.github/workflows'
   grep -nE 'changeset|release|"version"' package.json
   grep -nA3 'commitizen' pyproject.toml
   ```

   - If a workflow opens the pull request with the version by itself, do not open a second one: your work is the missing changesets, and the review of that pull request.
   - If the project publishes nothing, say that it needs no version.
   - If it has no tool, propose Changesets for JavaScript, or commitizen for Python, and ask before you add it.

4. Find the last release, and everything that changed after it:

   ```sh
   git fetch --tags
   git tag --list 'v*' --sort=-v:refname | head -3
   git log --oneline v1.4.2..origin/main
   git diff --stat v1.4.2..origin/main
   ```

   Without a tag, look for the last commit that changed the version. If the version in the manifest is higher than the last tag, a release was started and not finished: tell the user, and do not start another one.

5. Read what each change does for the users, in the code and not only in the title of the commit. Compare the public parts with the last release, one by one: commands, options, exports, default values, output that tools read, and the versions of the language that it asks for:

   ```sh
   git diff v1.4.2..origin/main -- package.json src/index.js
   ```

   A title such as `chore:` or `refactor:` can hide a breaking change.

6. Choose the level from the table of the standard. The highest level of all the changes wins. If the version starts with `0`, a breaking change moves the second number. Tell the user which changes decided it. If one is breaking, ask if it can wait, or if the old way can stay for a while with a warning.

7. Write the notes. Each one says what changes for who uses the package, and what they have to do, with the old and the new way for a breaking change. Leave out the tests, the CI and the changes inside.
   - **Changesets:** see what is there already, and write only what is missing, in `.changeset/` with a short name. Do not use the command that asks questions:

     ```sh
     pnpm exec changeset status --verbose
     ```

     ```md
     ---
     'my-package': minor
     ---

     Add the `--dry-run` option, which shows the result and changes no file.
     ```

     If a changeset has a wrong level, correct it.

   - **commitizen:** it reads the commits. See the plan first. If a title was wrong, give the level yourself, here and in step 8, with `--increment MAJOR`, `MINOR` or `PATCH`, and correct the changelog, which has the wrong title too:

     ```sh
     uv run cz bump --dry-run --yes
     ```

   If the user asked only for a changeset, stop here.

8. On a new branch, let the tool write the version and the changelog. Do not correct the version by hand:

   ```sh
   pnpm exec changeset version
   uv run cz bump --version-files-only --changelog --yes
   ```

   Use the script of the project in their place, if there is one. The changelog of Changesets for GitHub needs a token in `GITHUB_TOKEN`: the user can run the command with `GITHUB_TOKEN=$(gh auth token)`.

9. Read the result. The version is higher than the last tag and is the one that you said, all the files with the version agree, and a person who never saw the code understands the changelog. Run the checks of the project.

10. If the user wants it, open the pull request with the version. Do not merge it, do not create the tag, and do not publish: a person approves each release.

11. Tell the user the new version and why, what breaks, and what comes next: who merges, and then the tag, on the commit that is on `main` after the merge and not on the branch. If a workflow creates the tag, say so. If not, give the commands, and do not run them:

    ```sh
    git fetch origin
    git tag --annotate v1.5.0 1a2b3c4 --message "v1.5.0"
    git push origin v1.5.0
    ```
