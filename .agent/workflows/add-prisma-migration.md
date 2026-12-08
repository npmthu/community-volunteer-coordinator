# Add a Prisma migration

1. Edit `backend/prisma/schema.prisma`.
2. Start Postgres with `npm run db:up` and create a named migration with `npm run db:migrate -- --name <short-name>`.
3. Review the generated SQL and check constraints and indexes.
4. Regenerate Prisma Client with `npm run db:generate` (or the migration command).
5. Update seed data and tests if needed; never edit an applied migration.
6. Run typecheck and tests.
