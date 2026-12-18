# Architecture

```mermaid
flowchart LR
  Browser[React app] -->|GraphQL / Apollo| API[Express + Apollo]
  Browser -->|image uploads only| Upload[REST /upload]
  API --> Resolvers --> Services --> Repositories --> Prisma --> DB[(PostgreSQL)]
```

The frontend uses Apollo Client for server state and Redux Toolkit for client-only auth state. GraphQL resolvers delegate to services; services use repositories for persistence. The upload endpoint remains REST because it handles multipart files.

Authenticated avatar uploads are stored as generated image files in `AVATAR_STORAGE_DIR` and served from `/uploads`; the user's `avatarUrl` stores the configured `PUBLIC_API_URL` URL. Deployments must mount persistent storage at that directory.
