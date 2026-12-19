# Build from the repository root so npm can resolve both workspaces.
FROM node:24-bookworm-slim AS node-base

# Prisma's CLI and runtime require OpenSSL on Debian-based images.
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM node-base AS build

WORKDIR /app

# Prisma config is evaluated during client generation, but no database is used at build time.
ENV DATABASE_URL=postgresql://volunteer:build-only@127.0.0.1:5432/volunteer_event?schema=public \
    HUSKY=0

COPY . .

RUN npm ci
RUN npm run db:generate \
    && npm run codegen \
    && npm run build --workspace @volunteer-event/backend \
    && mkdir -p backend/dist/src/graphql/schema \
    && cp backend/src/graphql/schema/*.graphql backend/dist/src/graphql/schema/

# A separate target keeps the Prisma CLI and migration files available to a one-shot
# migration container without including development dependencies in the API image.
FROM build AS migrate

WORKDIR /app/backend

CMD ["/app/node_modules/.bin/prisma", "migrate", "deploy"]

FROM build AS production-dependencies

RUN npm prune --omit=dev --ignore-scripts

FROM node-base AS runtime

ENV NODE_ENV=production

WORKDIR /app/backend

COPY --from=production-dependencies /app/node_modules /app/node_modules
# npm keeps some workspace dependencies under backend/node_modules instead of hoisting them.
COPY --from=production-dependencies /app/backend/node_modules ./node_modules
# Prisma Client is generated in the build stage and is omitted from production installs.
COPY --from=build /app/node_modules/.prisma /app/node_modules/.prisma
COPY --from=build /app/backend/package.json ./package.json
COPY --from=build /app/backend/dist ./dist

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/src/server.js"]
