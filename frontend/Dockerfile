# Build from the repository root so npm can resolve both workspaces.
FROM node:24-bookworm-slim AS build

WORKDIR /app

# Prisma config is evaluated during client generation, but no database is used at build time.
ENV DATABASE_URL=postgresql://volunteer:build-only@127.0.0.1:5432/volunteer_event?schema=public \
    HUSKY=0

COPY . .

RUN npm ci
RUN npm run db:generate && npm run codegen

ARG VITE_GRAPHQL_URL=/graphql
ARG VITE_UPLOAD_URL=/upload
ARG VITE_GOOGLE_CLIENT_ID=

ENV VITE_GRAPHQL_URL=${VITE_GRAPHQL_URL} \
    VITE_UPLOAD_URL=${VITE_UPLOAD_URL} \
    VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}

RUN npm run build --workspace @volunteer-event/frontend

FROM nginx:stable-alpine AS runtime

COPY frontend/nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
