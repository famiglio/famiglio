---
name: encrypt-env-file
description: Encrypts an .env file with dotenvx, so that it can be in Git without showing its values, or adds an environment to a project that does it already. Use when the user asks to encrypt an .env file or environment variables, to commit or share the secrets of a project safely with the team, to set up dotenvx, or to change a value in an encrypted file. Not for a secret that has already leaked, or for reading settings in the code.
license: MIT
compatibility: Needs Git and Node.js, or another installation of dotenvx.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**)
---

# Encrypt an .env file

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `secrets` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/secrets.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/secrets.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/secrets.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. See what there is. Show only names, and never open an `.env` file that is not encrypted, or `.env.keys`:

   ```sh
   ls -A | grep '^\.env'
   git ls-files | grep -E '(^|/)\.env'
   git log --all --format='%h %s' -- .env .env.production .env.keys
   grep -oE '^(export )?[A-Za-z_][A-Za-z0-9_]*=' .env.production
   ```

   If a file with plain secrets, or `.env.keys`, is or was in a commit that was pushed, encrypting it now does not help: the values have leaked. Say so first, and use the `replace-leaked-secret` skill if there is one. New values must replace the old ones before you encrypt.

4. See if the project needs this. A file for one computer, such as `.env` or `.env.local`, can stay out of Git, with no encryption. Encrypt the files that the team or a server shares, with one file for each environment.

5. Prepare `.gitignore` before you create any key. The private keys and the plain files stay out, and only the encrypted files go through, by name:

   ```gitignore
   .env
   .env.*
   !.env.example
   !.env.production
   ```

   ```sh
   git check-ignore .env.keys
   ```

   The command must print `.env.keys`. If it does not, stop here.

6. Install dotenvx as a dependency of the project, after the user agrees to add it:

   ```sh
   pnpm add @dotenvx/dotenvx
   ```

   It is a development dependency only if the programs in production do not start with it.

7. Encrypt the file. If a value is missing, let the user write it in the file with their editor: in a command, it stays in the history of the terminal and in this chat.

   ```sh
   pnpm exec dotenvx encrypt -f .env.production
   ```

   It writes the private key in `.env.keys`, and keeps the same key when the file has one already. Do not use its options that send the keys to a service, such as `armor`, unless the user asks for it.

8. Check that no value is in plain text. This prints the numbers of the lines that can have one, and not the lines. It must print nothing:

   ```sh
   grep -nvE '^[[:space:]]*(#[^=]*)?$|^DOTENV_PUBLIC_KEY|=["'"'"']?encrypted:[A-Za-z0-9+/=]+["'"'"']?$' .env.production | cut -d: -f1
   ```

   dotenvx does not encrypt comments, and an old value often stays in one, such as `# API_TOKEN=...`, also after a value on the same line. Give the user the numbers of those lines, and let them take the comments out in their editor. Ask them to read the other comments too, because a secret without `=` is not found.

   Run `encrypt` again after each change of the file, because a new value is in plain text until then.

9. Start the programs with the file, and always with `--strict`:

   ```sh
   pnpm exec dotenvx run --strict -f .env.production -- node src/server.js
   ```

   Without `--strict`, a missing key is only a message: the program starts, and gets the encrypted text in the place of the value. Try it once, with a command that prints only if a variable is there:

   ```sh
   pnpm exec dotenvx run --strict -f .env.production -- node -e 'console.log(Boolean(process.env.API_TOKEN))'
   ```

   Never run `dotenvx get`, `dotenvx decrypt` or `dotenvx keypair`: they print secrets.

10. Say where the private key goes, and let the user move it. People share it with a password manager. A server or a workflow gets only the key of its own environment, as a secret with the name that is in `.env.keys`, such as `DOTENV_PRIVATE_KEY_PRODUCTION`. If the key is lost, nobody can read the file anymore, so it needs a second copy before anyone relies on it.

11. Update `.env.example` with all the names and no real value, and the setup guide with how to get the key and how to change a value.

12. Before a commit, see that `git status --short` shows the encrypted file, and neither `.env.keys` nor a plain file. Then tell the user which files are encrypted, where the keys are, what they have to do by hand, and what you did not check.
