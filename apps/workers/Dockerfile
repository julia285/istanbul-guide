FROM node:22-slim AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* ./
COPY packages/db/package.json packages/db/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/ai-agents/package.json packages/ai-agents/package.json
COPY apps/workers/package.json apps/workers/package.json
RUN pnpm install --frozen-lockfile
COPY packages/db packages/db
COPY packages/shared packages/shared
COPY packages/ai-agents packages/ai-agents
COPY apps/workers apps/workers
# db's build script runs `prisma generate` and compiles the dist/ that the
# other packages import — `generate` alone leaves dist/ missing.
RUN pnpm --filter @istanbul-guide/db build
RUN pnpm --filter @istanbul-guide/shared build
RUN pnpm --filter @istanbul-guide/ai-agents build
RUN pnpm --filter @istanbul-guide/workers build

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /repo/node_modules /repo/node_modules
COPY --from=build /repo/packages /repo/packages
COPY --from=build /repo/apps/workers /repo/apps/workers
WORKDIR /repo/apps/workers
CMD ["node", "dist/scheduler/run.js"]
