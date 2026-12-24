---
name: write-pull-request
description: Opens a pull request for the work on a branch, or corrects its title and description, with an honest list of the checks that ran. Use when the user asks to open, create, draft or send a pull request or PR, to push a branch for review, or to write or fix the title or the description of a PR. Not for reviewing one.
license: MIT
compatibility: Needs Git and the GitHub CLI (gh), signed in.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Write a pull request

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read two standards in full: `pull-requests`, about the branch, the description and the checks, and `commit-messages`, about the title. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read the instructions of the project, such as `AGENTS.md` and `CONTRIBUTING.md`, and its template, often `.github/PULL_REQUEST_TEMPLATE.md`. Where they differ from the standards, follow the project.

4. See where the work is, and find the base branch, which is usually `main`:

   ```sh
   git status --short --branch
   git fetch origin
   gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
   gh pr list --head "$(git branch --show-current)"
   git log --oneline origin/main..HEAD
   ```

   If the branch already has an open pull request, update that one in step 9, and do not open another.

5. Prepare the branch:
   - If the work is on the base branch, create a branch from where you are. The commits come with it. Do not reset the base branch: tell the user if it has commits that are not on the remote.
   - If there are changes without a commit, commit the ones of this work. Leave the others out, and tell the user.
   - If the branch has more than one purpose, stop, and suggest how to split it.

6. Read everything that the pull request will have. If you find a secret, stop and tell the user before you push. Fix the leftovers, such as a forgotten test line:

   ```sh
   git diff origin/main...HEAD
   ```

7. Run the checks that the template and the instructions of the project name, and write down each result. If one fails because of this work, fix it. If you cannot run one, or it still fails, the description has to say so.

8. Find the issues that this work finishes, in the name of the branch, the commits and the request of the user. Read each one, to see that the work really finishes it. Do not guess a number:

   ```sh
   gh issue view 14
   ```

9. Write the description in a temporary file outside the repository, from the template. Fill in each part, and delete its hints. Then push the branch, and open a draft:

   ```sh
   git push -u origin HEAD
   gh pr create --draft --base main --title "feat: add a dark theme" --body-file <file>
   ```

   For a pull request that exists, read its description first, and keep what others wrote in it:

   ```sh
   gh pr view --json title,body
   gh pr edit --title "feat: add a dark theme" --body-file <file>
   ```

   If the remote refuses the push, do not force it: tell the user why it failed.

10. Read the result as a reviewer sees it:

    ```sh
    gh pr view
    gh pr diff
    gh pr checks
    ```

11. Give the user the link, and say which checks ran, which did not, and what you left out. Leave the pull request as a draft, unless the user asked for a review and the checks pass: then run `gh pr ready`. Merge it only if the user asked for it.
