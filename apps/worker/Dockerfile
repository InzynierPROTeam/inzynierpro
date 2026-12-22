# syntax=docker/dockerfile:1
# Build from the repository root: docker build -f apps/worker/Dockerfile .

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-alpine AS tools
ENV CI=true \
  PNPM_HOME=/pnpm \
  PATH=/pnpm:$PATH \
  pnpm_config_verify_deps_before_run=false \
  TURBO_TELEMETRY_DISABLED=1 \
  DO_NOT_TRACK=1
RUN --mount=type=cache,id=npm-cache,target=/root/.npm \
  npm install --global pnpm@latest turbo@latest
WORKDIR /repo

FROM tools AS pruner
COPY . .
RUN turbo prune @inzpro/worker --docker

FROM tools AS builder
# Manifests first, so dependencies are reinstalled only when they change.
COPY --from=pruner /repo/out/json/ .
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
  pnpm install --frozen-lockfile --ignore-scripts
COPY --from=pruner /repo/out/full/ .
RUN --mount=type=cache,id=inzpro-worker-turbo,target=/repo/.turbo \
  turbo build --filter=@inzpro/worker \
  && node packages/backend/scripts/TraceRuntime.ts /repo /app \
  apps/worker/dist/main.js apps/worker/dist/status.js

FROM node:${NODE_VERSION}-alpine AS runtime
ARG RELEASE_SHA=development
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
ENV NODE_ENV=production \
  RELEASE_SHA=${RELEASE_SHA}
# Owned by root and run as node, so the process cannot change its own code.
COPY --from=builder /app /app
WORKDIR /app/apps/worker
USER node

FROM runtime AS runner
# The worker writes its heartbeat while its consumers run.
HEALTHCHECK --interval=30s --timeout=3s --start-period=30s --start-interval=2s --retries=3 \
  CMD test -n "$(find "${WORKER_HEARTBEAT_FILE:-/tmp/inzpro-worker-heartbeat.json}" -mmin -1)" || exit 1
# SIGTERM releases the job the worker holds.
CMD ["node", "dist/main.js"]
