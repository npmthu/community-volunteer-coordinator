# Coding rules

- Follow the backend layering: resolver → service → repository → Prisma.
- Keep business logic out of GraphQL resolvers and React components.
- Do not use `any`; use generated GraphQL types and explicit domain types.
- Validate untrusted inputs at the boundary.
- Keep changes small enough to review in one pull request.
- Never commit secrets or real local environment files.
- Never edit generated files by hand; update their source and run codegen.
- Ask the team before adding dependencies.
- Keep server state in Apollo Client; Redux is for client-only state.
