# Add a GraphQL operation end to end

1. Add or update the module schema in `backend/src/graphql/schema/`.
2. Add repository methods for database access, then service methods for behavior.
3. Add typed resolvers that call the service; validate arguments at the boundary.
4. Add the frontend operation under `frontend/src/features/<feature>/graphql/`.
5. Run `npm run codegen`, then use generated hooks and resolver types.
6. Add tests at the service or UI boundary and update Bruno requests when useful.
7. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.
