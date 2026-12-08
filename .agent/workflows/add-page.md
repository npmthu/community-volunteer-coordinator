# Add a page

1. Add a thin route-level component under `frontend/src/pages/`.
2. Add feature behavior and GraphQL documents under the matching feature folder.
3. Reuse shared UI from `components/`; keep server data in Apollo Client.
4. Add the route in `app/router.tsx` and check the fallback route.
5. Run lint, typecheck, tests, and build.
