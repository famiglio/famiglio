---
name: replace-leaked-secret
description: Guides the answer to a secret that other people could have read, such as a password, a token or a key in a commit, a log, a chat or a web page. A new secret comes first, and then the cleanup. Use when the user says that they pushed, committed, published, pasted or logged a secret, a key or an .env file, when a scanner or GitHub reports one, or asks to remove a secret from the Git history. Not for looking for secrets in a whole repository, or for a vulnerability in the code.
license: MIT
compatibility: Needs Git. Uses the GitHub CLI (gh) when it is signed in.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Replace a leaked secret

1. Tell the user at once, unless they said that the secret never left their computer: revoke it now, at the service that gave it, and create a new one. Deleting the commit or the message does not help, because someone can have a copy. Say where to do it, if you know the service. You cannot do this for them, unless they ask and a tool of the project does it. Then go on, only to read, until step 7.

2. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

3. Read the `secrets` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/secrets.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/secrets.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/secrets.local.md`, read it too. It has the changes of the project, and wins where the two differ.

4. Never write the secret: not in a command, in a file, in a commit or in your answer. Do not search for its value. Name it by its variable or by its file, and use only commands that do not show the content:

   ```sh
   git log --all --format='%h %ad %an %s' --date=iso -- .env
   git log --all --format='%h %ad %s' --date=iso -G'API_TOKEN *[=:]'
   git grep -lE 'API_TOKEN'
   grep -oE '^(export )?[A-Z][A-Z0-9_]*=' .env
   ```

   Never use `git show`, `git diff` or `git log -p` on those commits.

5. Find out if it has left the computer, and how far it went:

   ```sh
   git branch --remotes --contains 1a2b3c4
   git tag --contains 1a2b3c4
   gh repo view --json visibility,forkCount
   gh run list --limit 20
   ```

   - **The commit is in a remote branch or in a tag, or was pushed and then removed:** it has leaked, also if the repository is private. Ask the user about pushes that you cannot see.
   - **The commit was never pushed, and nobody else saw the secret:** it has not leaked through Git. Take it out of the local commits, as in step 10, and say that a new secret is still the safest choice. If it is in this chat, or in a log, it has left the computer.
   - **It was in a package, an image, a log of CI or a web page:** the copies there are public too, for the time when it was there.

6. List everything that it opened, because that is what must be replaced too:
   - A `.env` file: every secret in it, and not only the one that the user named.
   - A private key of `.env.keys`: every secret in the encrypted files that it opens, also in their old versions in Git.
   - A password that is used in other places: each of those places.

7. If the secret has leaked, stop here until the user says that the old one is revoked. Until then, change no file and no commit, also if the user asked only for the cleanup: no `git rm`, and no `.gitignore`. Start your answer with what to revoke, and then say how far it went and what you will clean up after that.

8. Help to put the new secret in place. Find who uses the old one: the code, the workflows, the settings of the servers. Tell the user where to write the new value, and let them write it, so that it never passes through you. For GitHub, this command asks for the value without showing it:

   ```sh
   gh secret set API_TOKEN
   ```

   Then see that the programs work with the new one, and that the old one is refused.

9. Ask the user to look for strange use in the pages of the service, from the moment of the leak: sign-ins, calls, costs, new keys or new users. If there is some, or if the data of other people was within reach, it is more than a leaked secret: say that whoever is responsible for the project must know now, because there can be legal duties with short times.

10. Now clean up:
    - Take the secret out of the files, and read it from the environment.
    - Add the file to `.gitignore`, and stop tracking it with `git rm --cached .env`, which keeps the copy on the computer. Update `.env.example`, without values.
    - Delete the logs, the packages or the messages that have it, if it is possible. Each of them needs a yes.
    - In commits that were never pushed, rewrite them: `git commit --amend` for the last one. Ask first, and see that nothing else is lost.
    - In commits that were pushed, do not rewrite the history on your own. It does not take the secret back, it breaks the copies of everyone, and GitHub keeps the old commits for a while. When the old secret is dead, it is rarely worth it. If the user still wants it, they decide, and everyone who works on the project must know first.

11. Stop the next one: compare the project with the standard, above all `ignored-secret-files`, `blocked-pushes` and `no-printed-secrets`. Show what is missing, and fix what the user chooses. A setting on GitHub needs its own yes.

12. Write nothing public about the leak, such as an issue, a commit message or a pull request, until the old secret is revoked. After that, say only what is useful, and never the value.

13. Tell the user, in this order: what they still have to do by hand, what is replaced and who confirmed it, what you changed, and what you could not check. Never say that the leak is closed if nobody has confirmed that the old secret is revoked.
