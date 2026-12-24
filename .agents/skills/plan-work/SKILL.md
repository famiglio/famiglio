---
name: plan-work
description: Splits a piece of work into steps, and writes them in GitHub as a plan issue with one issue for each step, so that anyone can continue. Use when the user asks to plan work, to break a feature or a large change into tasks or issues, to open issues for what is left to do, or to add steps to an open plan. Not for doing the work.
license: MIT
compatibility: Needs Git and the GitHub CLI (gh), signed in.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Plan work

1. See if the project has its own standards, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `work-on-issue` standard in full. It has the rules for the issues, and these steps only say when to apply them:
   - If the project has `docs/standards/work-on-issue.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/work-on-issue.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/work-on-issue.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read the instructions of the project, such as `AGENTS.md` and `CONTRIBUTING.md`, and its issue forms in `.github/ISSUE_TEMPLATE/`. Where they differ from the standard, follow the project.

4. Look for the same work, open or closed. Search with a few different words:

   ```sh
   git status --short
   gh issue list
   gh pr list
   gh issue list --state all --search "dark theme"
   ```

   If a plan for this work is open, read it and its issues, and add to it. Do not write a second one.

5. Read the code that the work touches, until you can say what each step changes and how to check it. If the answer to a question changes the steps, ask the user now.

6. Split the work. Each step is one pull request, makes sense alone, and leaves the project working. Put the steps in the order of the work, and say when one needs another. If there is only one step, do not write a plan: suggest a single issue, or none when the change is small.

7. Show the user the goal, and for each step the title, what changes, how to check it and the label. Then wait for a yes: issues are public to everyone who can see the repository, and send notifications. A request to plan is not a yes to the steps, which the user has not seen yet. If a step is about a security problem, keep it out of the issues, and say how the project wants it reported.

8. Open one issue for each step, in order. The command line does not use the issue forms, so write the same parts as headings, in a temporary file outside the repository. Use only labels that exist:

   ```sh
   gh label list
   gh issue create --title "Add the theme colors" --label enhancement --body-file <file>
   ```

   If a command fails, see which issues exist before you try again, so that none is there twice.

9. Open the plan issue, with the goal, the task list and the label that fits. Use the real numbers that the commands gave you:

   ```md
   - [ ] #12
   - [ ] #13
   ```

   For a plan that is already open, read its body first, add only the new lines, and keep the rest as it is:

   ```sh
   gh issue view 14 --json body --jq .body > <file>
   gh issue edit 14 --body-file <file>
   ```

   If the issues have a part for the plan, write the number of the plan there.

10. Read the plan as others see it, and check that each number leads to the right step:

    ```sh
    gh issue view 14
    ```

11. Give the user the link of the plan, and say which step comes first. Do not start the work, unless the user asked for it.
