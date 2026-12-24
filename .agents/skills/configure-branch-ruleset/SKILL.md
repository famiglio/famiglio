---
name: configure-branch-ruleset
description: Protects the main branch of a GitHub repository with a ruleset that is kept in a file, such as pull requests only, required checks and no force push, or changes the one that exists. Use when the user asks to protect main or the default branch, to require a check, a review or a pull request before the merge, to set up branch protection or a ruleset, or when a pull request waits forever for a check that does not exist. Not for writing the checks.
license: MIT
compatibility: Needs Git and the GitHub CLI (gh), signed in. Only an administrator can apply the ruleset.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**) Read(/${CLAUDE_PLUGIN_ROOT}/skills/configure-branch-ruleset/assets/**)
---

# Configure the branch ruleset

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `branch-protection` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/branch-protection.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/branch-protection.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/branch-protection.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. See what protects the branch now, and who owns the repository. These commands only read:

   ```sh
   gh repo view --json nameWithOwner,isInOrganization,visibility,defaultBranchRef,squashMergeAllowed,viewerCanAdminister
   gh api "repos/{owner}/{repo}/rulesets"
   gh api "repos/{owner}/{repo}/rules/branches/main"
   gh api "repos/{owner}/{repo}/branches/main/protection"
   ls .github/rulesets
   ```

   Use the name of the default branch. The last call answers 404 when there is no classic protection. An error 403 that asks to upgrade means that the plan of the account has no rulesets for a private repository: tell the user, and stop.

   If there is a ruleset already, keep what it has and change only what the user asked. If the file and GitHub differ, show the difference, and ask which one is right.

4. Find the checks to require. Take the names from the pull requests, and not from the files, because GitHub compares the exact name:

   ```sh
   gh pr list --state all --limit 5
   gh pr checks 12 --json name,workflow,event
   ```

   Then read the workflow of each check. Require it only if it starts on every pull request: no `paths`, no `branches` that leaves some out, and no `if:` that can skip the job. If a check has never run on a pull request, do not require it yet.

5. Ask the user what only they know: how many people maintain the project, if you cannot tell, because it decides if a review is required. Do not require a review in a project of one person: nobody could merge.

6. Write `.github/rulesets/protect-default-branch.json` from the [template](assets/protect-default-branch.json):
   - Put the names of step 4 in `required_status_checks`. The `integration_id` 15368 is GitHub Actions. For a check of another app, take the number from `gh api "repos/{owner}/{repo}/commits/<sha>/check-runs" --jq '.check_runs[] | [.name, .app.id]'`. Without any check, remove the whole rule.
   - Set `required_approving_review_count` from step 5.
   - In the repository of a person, and not of an organization, remove the `OrganizationAdmin` entry: GitHub does not accept it there.

7. See that the file is valid JSON, and run the checks of the project. Then show the user what will change, in words: what nobody can do anymore, which checks block the merge, and who can bypass the rules.

8. Leave the file for a pull request, and do not apply it: the standard asks for a review first. If the user asks to apply it now, say exactly what you are about to change on GitHub, and wait for a yes. A yes to write the file is not a yes to apply it. Then:

   ```sh
   gh api --method POST "repos/{owner}/{repo}/rulesets" --input .github/rulesets/protect-default-branch.json
   ```

   To change a ruleset that exists, use its number, so that there is never a second one:

   ```sh
   gh api --method PUT "repos/{owner}/{repo}/rulesets/123" --input .github/rulesets/protect-default-branch.json
   ```

   If `squashMergeAllowed` is false, nobody could merge: that setting must change first, with its own yes.

9. After it is applied, compare what GitHub has with the file. Remove the old classic protection only when the new rules cover all that it did, and after a yes:

   ```sh
   gh api "repos/{owner}/{repo}/rules/branches/main"
   ```

10. To rename or delete a required job, follow the order of the standard: first remove its name from the ruleset on GitHub, then change the workflow, and then require the new name.

11. Tell the user what is in the file, if it is active on GitHub or not, and what is still to do by hand.
