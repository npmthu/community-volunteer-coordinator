# Architecture

```mermaid
flowchart LR
  Browser[React app] -->|GraphQL / Apollo| API[Express + Apollo]
  Browser -->|image uploads only| Upload[REST /upload]
  API --> Resolvers --> Services --> Repositories --> Prisma --> DB[(PostgreSQL)]
```

The frontend uses Apollo Client for server state and Redux Toolkit for client-only auth state. GraphQL resolvers delegate to services; services use repositories for persistence. The upload endpoint remains REST because it handles multipart files.
