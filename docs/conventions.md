# Team conventions

## Git and pull requests

- Create feature branches named `feat/<ticket>-short-name`.
- Open pull requests into `main` and request at least one review.
- Squash merge approved pull requests.
- Do not push directly to `main`.
- Use clear Conventional Commit-style messages; there is no commit message hook.

## Code

- Keep resolvers thin and follow resolver → service → repository → Prisma.
- Validate inputs at boundaries, use strict TypeScript, and avoid `any`.
- Keep generated code generated; edit schema/documents and rerun codegen.
- Run lint, typecheck, tests, and build before requesting review.
