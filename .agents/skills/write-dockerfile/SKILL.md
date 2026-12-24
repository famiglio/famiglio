---
name: write-dockerfile
description: Writes a Dockerfile and a .dockerignore that give a small image, without secrets, which does not run as root, or corrects the ones of a project, and then builds and starts the image to check it. Use when the user asks to containerize or dockerize an app, to write, check or fix a Dockerfile, or because an image is too large, builds slowly, uses latest, runs as root, has a secret inside or takes ten seconds to stop. Not for a workflow that builds or publishes the image, or for only a Docker Compose file.
license: MIT
compatibility: Needs Docker with BuildKit, or Podman, to check the image. Hadolint and Trivy are optional.
allowed-tools: Read(/${CLAUDE_PLUGIN_ROOT}/standards/**) Read(/${CLAUDE_PLUGIN_ROOT}/skills/write-dockerfile/assets/**)
---

# Write a Dockerfile

1. See which standards the project has, before you read any. The folder can be missing:

   ```sh
   ls docs/standards
   ```

2. Read the `containers` standard in full. It has the rules, and these steps only say when to apply them:
   - If the project has `docs/standards/containers.md`, read it, and not the one of the plugin.
   - If it does not, read `${CLAUDE_PLUGIN_ROOT}/standards/containers.md`. It is in the plugin: the `standards/` folder is two levels above the folder of this skill.
   - If the project has `docs/standards/containers.local.md`, read it too. It has the changes of the project, and wins where the two differ.

3. Read how the program is built and started: its instructions, such as `AGENTS.md`, its scripts, its package manager and the exact versions, the port, the files that it writes, and the variables that it needs. Read the `Dockerfile` and the `.dockerignore` that exist, and correct them instead of starting again. If its tools are on this computer, build and start the program without a container first, so that you know its problems before you write the image. If they are missing or have another version, go on: the image brings its own.

4. If a secret is in the `Dockerfile`, or in an image that was published, say so first, without its value. A new `Dockerfile` does not take it out of the old images: a new secret must replace it, with the `replace-leaked-secret` skill if there is one.

5. Write the `.dockerignore` first. Start from the [template](assets/dockerignore), and add the other build output and local files of the project. If the project has one, add only what is missing.

6. Choose the base image: the version of the language that the project declares, in its `slim` form. Take a smaller one, such as Alpine or distroless, only if the dependencies work there. Ask the registry for the digest, and never write one from memory:

   ```sh
   docker buildx imagetools inspect node:26-slim --format '{{json .Manifest.Digest}}'
   ```

   Without Docker, the registry answers too:

   ```sh
   image=library/node tag=26-slim
   token=$(curl -s "https://auth.docker.io/token?service=registry.docker.io&scope=repository:$image:pull" | sed -E 's/.*"token":"([^"]+)".*/\1/')
   curl -sI -H "Authorization: Bearer $token" -H 'Accept: application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json' "https://registry-1.docker.io/v2/$image/manifests/$tag" | grep -i '^docker-content-digest'
   ```

7. Write the `Dockerfile`. For Node.js with pnpm, start from the [template](assets/node-pnpm.dockerfile), and replace `PNPM_VERSION` and each `<...>`. For another language, keep the same order: the dependencies from the lock file, the source, the build, and then a final image with only the result. Mind these:
   - Node.js 25 and later have no Corepack. Install the version of pnpm that is in `packageManager`.
   - The `prepare` script of the project also runs at the install, before the source is there, and one that installs Git hooks fails. `pnpm install --ignore-scripts` leaves out all the scripts: use it only if no dependency needs its own, which `allowBuilds` in `pnpm-workspace.yaml` shows.
   - If the program has no dependencies in production, do not copy `node_modules`.
   - A program in Go or Rust can run in an image without a shell, such as distroless, with its `nonroot` user.

8. See that the program stops when it is asked to. In a container it is process 1, and the system then ignores `SIGTERM` if the program does not handle it. Look for a handler, such as `process.on('SIGTERM', ...)`. If there is none, tell the user, and add one only if they agree: it is a change in the program. `docker run --init` helps until then.

9. Build the image, start it with fake values for its variables, and check it. Choose a number for `<id>`, such as the output of `date +%s`, and use the same one everywhere, so that you never touch an image or a container of someone else. Run the commands one at a time. If `docker run` says that the name is in use, choose another number:

   ```sh
   docker build -t app-check:<id> .
   docker run -d --name app-check-<id> -p 127.0.0.1:3000:3000 app-check:<id>
   docker logs app-check-<id>
   curl -si http://127.0.0.1:3000/
   docker top app-check-<id>
   time docker stop app-check-<id>
   docker inspect app-check-<id> --format '{{.State.ExitCode}}'
   docker image ls app-check:<id>
   ```

   The program answers, it does not run as `root`, and it stops in less than ten seconds, with an exit code that is not 137.

10. Look for secrets and for files that do not belong there, in the files and in the layers. The last command must print nothing that you cannot explain:

    ```sh
    docker history --no-trunc app-check:<id>
    docker export app-check-<id> | tar -t | grep -E '(^|/)(\.env|\.git/|\.npmrc|.*\.(pem|key)$)|^app/(src|tests?)/'
    ```

    Then run the tools that are installed. Do not install one without asking:

    ```sh
    hadolint Dockerfile
    trivy image --severity HIGH,CRITICAL --scanners vuln,secret app-check:<id>
    ```

    A problem in the base image needs a newer one. If there is none yet, tell the user.

11. Remove only what you created: `docker rm -f app-check-<id>` and `docker rmi app-check:<id>`. Never use `docker system prune`, which deletes the work of others.

12. Tell the user the size of the image, how to build and start it, which variables it needs, and what each check found. If Docker is not there or does not answer, say that nobody has built the image yet. Do not publish the image, and do not commit, unless the user asked for it.
