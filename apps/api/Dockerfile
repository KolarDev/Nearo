# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && corepack enable
WORKDIR /workspace

FROM base AS build
COPY . .
# Install the API and root build tooling; the mobile and web projects are not built.
RUN pnpm install --frozen-lockfile --filter @nearo/api... --filter nearo
RUN pnpm --filter @nearo/api build
# pnpm 10's legacy deploy produces an isolated production dependency tree.
RUN pnpm --filter @nearo/api --prod deploy --legacy /deploy \
    && rm -rf /deploy/dist /deploy/prisma \
    && cp -R apps/api/dist /deploy/dist \
    && cp -R apps/api/prisma /deploy/prisma
# Generate in the deployment tree so Prisma's Linux client and engines are portable.
WORKDIR /deploy
RUN DATABASE_URL=postgresql://unused:unused@localhost:5432/unused \
    node node_modules/prisma/build/index.js generate --schema prisma/schema.prisma

FROM node:22-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production PORT=3001
WORKDIR /app
COPY --from=build --chown=node:node /deploy/ ./
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3001/api/v1/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
# Prisma deploy uses a database advisory lock. Never serve against unapplied migrations.
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && exec node dist/main.js"]
