# ADR 0001: Monorepo and application stack

- **Status:** Accepted
- **Date:** 2026-12-08

## Decision

Keep the React/Vite frontend and Express/Apollo backend in npm workspaces. Use GraphQL for related application data, Apollo Client for frontend server state, Prisma with PostgreSQL for persistence, and REST for multipart image uploads.

## Rationale

The monorepo keeps a small team's changes and shared GraphQL contract together. GraphQL lets pages request related event and shift data in one typed operation. Prisma provides typed database access and tracked migrations. Uploads use REST because multipart handling is a natural fit for a dedicated endpoint.
