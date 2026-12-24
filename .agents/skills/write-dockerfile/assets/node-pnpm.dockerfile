# syntax=docker/dockerfile:1

# Builds the program, with the tools that only the build needs.
FROM node:<version>-slim@sha256:<digest> AS builder
WORKDIR /app
RUN npm install --global pnpm@PNPM_VERSION
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json ./
COPY src ./src
RUN pnpm run build && pnpm prune --prod

# Has only what the program needs to run.
FROM node:<version>-slim@sha256:<digest>
WORKDIR /app
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
USER node
EXPOSE <port>
CMD ["node", "dist/index.js"]
