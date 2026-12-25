---
name: plan-work
description: Splits a piece of work into steps, and writes them in GitHub as a plan issue with one sub-issue for each step, in one or several repositories, with what blocks each one, so that anyone can continue. Use when the user asks to plan work, to break a feature or a large change into tasks or issues, to open issues for what is left to do, to add steps to an open plan, to say which issue blocks another, or to put a plan in a GitHub Project. Not for doing the work.
license: MIT
compatibility: Needs Git and a recent GitHub CLI (gh), signed in. A GitHub Project also needs the "project" scope of gh.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Plan work

1. See if the project has its own standards, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read two standards in full: `work-on-issue`, about the issues and the plan, and `planning`, about blockers, several repositories and the GitHub Project. They have the rules, and these steps only say when to apply them. For each one:
   - If the project has `docs/standards/<standard>.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/<standard>.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/<standard>.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read the instructions of the project, such as `AGENTS.md` and `CONTRIBUTING.md`, and its issue forms in `.github/ISSUE_TEMPLATE/`. Where they differ from the standards, follow the project.

4. Look for the same work, open or closed. Search with a few different words:

   ```sh
   git status --short
   gh issue list
   gh pr list
   gh issue list --state all --search "dark theme"
   ```

   If the work changes other repositories too, look there as well, with `--repo <owner>/<repository>`.

   If a plan for this work is open, read it and its issues, and add to it. Do not write a second one.

5. Read the code that the work touches, until you can say what each step changes and how to check it. If the answer to a question changes the steps, ask the user now.

6. Split the work. Each step is one pull request in one repository, makes sense alone, and leaves the project working. Put the steps in the order of the work. For each step, find what really blocks it: another step, an issue that exists, or something outside the issues. If there is only one step, do not write a plan: suggest a single issue, or none when the change is small.

7. If the steps are in several repositories, choose the one for the plan, and look for the GitHub Project of the work:

   ```sh
   gh project list --owner <owner>
   ```

   If none fits, or several do, ask the user which one to use, or if you can create one. If `gh` says that a scope is missing, ask the user to run `gh auth refresh --hostname github.com -s project`, and go on without the project until then.

8. Show the user the goal, the repository of the plan and the project, if there is one. For each step show the title, the repository, what changes, how to check it, the label and what blocks it. Then wait for a yes: issues are public to everyone who can see the repository, and send notifications. A request to plan is not a yes to the steps, which the user has not seen yet. If a step is about a security problem, keep it out of the issues, and say how the project wants it reported.

9. See which labels exist, in each repository. Use only those, and ask before you create one that the standard needs, such as `blocked`:

   ```sh
   gh label list --repo <owner>/<repository>
   ```

10. Open the plan issue first, with the goal and the label that fits. The command line does not use the issue forms, so write the same parts as headings, in a temporary file outside the repository. Do not list the steps in the text: they are the sub-issues.

    ```sh
    gh issue create --repo <owner>/<repository> --title "Plan: add a dark theme" --label enhancement --body-file <file>
    ```

    For a plan that is already open, keep its text as it is, and only add the new steps to it.

11. Open one issue for each step, in the order of the work, so that the issue that blocks another one exists before it. Use the links that the commands gave you, which also work in another repository:

    ```sh
    gh issue create --repo <owner>/<repository> --title "Add the switch" --label enhancement --body-file <file> --parent <link of the plan> --blocked-by <link of the blocker>
    ```

    - Leave out `--blocked-by` when nothing blocks the step. For several blockers, put a comma between the links.
    - If the step is an issue that exists, add it with `gh issue edit <link> --parent <link of the plan> --add-blocked-by <link of the blocker>`. If it already has another parent, ask the user first.
    - If a command fails, see which issues exist before you try again, so that none is there twice.

12. If there is a project, add the plan and each step to it:

    ```sh
    gh project item-add <number> --owner <owner> --url <link of the issue>
    ```

13. Read the result as others see it. Check that the plan has every step, in the right order, and that each step has the right blockers:

    ```sh
    gh issue view of the plan subIssues < link > --json
    gh issue view of a step parent,blockedBy < link > --json
    ```

14. Give the user the link of the plan, and say which steps can start now, and what blocks the others. Do not start the work, unless the user asked for it.
