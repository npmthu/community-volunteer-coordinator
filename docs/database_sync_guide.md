# DATABASE SYNCHRONIZATION GUIDE

**Project:** Community Volunteer Coordinator  
**Target audience:** Members who have cloned the project and set up their local environment.  
**Operating systems:** Windows (PowerShell) and macOS (Terminal).

## 1. Purpose

Provide instructions for synchronizing Database changes.

The changes include:

- `backend/prisma/schema.prisma`: structure of 9 business tables.
- `backend/prisma/migrations/20261211062653_finalize_database_schema/migration.sql`: the fourth Migration, updating Enums, default values, and CHECK Constraints.
- `backend/prisma/seed.ts`: a sample dataset containing 118 records on a clean Database.

Members do not need to redesign the Schema, Migration, or Seed Data.

- Docker Desktop: must be installed if not already available.
- PostgreSQL: no separate installation is required because Docker is used.
- pgAdmin 4: optional; Prisma Studio can be used instead.
- Prisma: already declared in the project dependencies.

## 2. Synchronize Source Code from GitHub

### Step 1: Check the current branch and status

Open the Terminal in the project root directory `community-volunteer-coordinator`:

```bash
git branch --show-current
git status
```

### Step 2: Fetch code from GitHub

```bash
git fetch origin
```

### Step 3: Update the main branch

Switch to the `main` branch:

```bash
git switch main
```

Synchronize the latest code from GitHub:

```bash
git pull --ff-only origin main
```

After successful execution, the local `main` branch will contain the changes from Ticket CVC-6.

### Step 4: Synchronize changes into the current feature branch

Switch back to your personal working branch:

```bash
git switch TEN_BRANCH_CUA_BAN
```

Integrate the latest changes from the `main` branch:

```bash
git merge main
```

**Note:**

- Skip this step if you are working directly on the `main` branch.

### Step 5: Verify synchronization results

```bash
git status
git log -5 --oneline
```

Check the Database files in the `backend/prisma` directory:

```text
backend/
└── prisma/
    ├── migrations/
    │   └── 20261211062653_finalize_database_schema/
    │       └── migration.sql
    ├── schema.prisma
    └── seed.ts
```

> **Operating system support:** All Git commands above can be used on Windows (PowerShell) and macOS (Terminal).

## 3. Check Configuration and Start PostgreSQL

If dependencies are not fully installed or `package-lock.json` has changed after synchronizing the source code, run the following command in the project root directory:

```bash
npm ci
```

Check whether Docker is installed and running:

```bash
docker --version
docker compose version
docker info
```

If Docker Desktop is not installed, download it from:
https://www.docker.com/products/docker-desktop/

- Windows: use WSL 2 if required by Docker.
- macOS: select the appropriate Apple Silicon or Intel version.
- The PostgreSQL Image will be automatically downloaded by Docker when running `npm run db:up`.

Default team configuration:

| Parameter  | Value                              |
| ---------- | ---------------------------------- |
| Host       | localhost                          |
| Local port | 5433                               |
| Database   | volunteer_event                    |
| Username   | volunteer                          |
| Password   | According to the local `.env` file |

Check the `.env` file in the project root directory:

```env
POSTGRES_USER=volunteer
POSTGRES_PASSWORD=volunteer_local
POSTGRES_DB=volunteer_event
POSTGRES_PORT=5433
```

Check `DATABASE_URL` in the `backend/.env` file:

```env
DATABASE_URL=postgresql://volunteer:volunteer_local@localhost:5433/volunteer_event?schema=public
```

This is a sample local configuration.

- If a different password is used, update DATABASE_URL accordingly.

- If the configuration is already correct, no changes are required.
  Do not commit the `.env` file to GitHub.

Open Docker Desktop, then run the following commands in the project root directory:

```bash
npm run db:up
docker compose -f docker/docker-compose.yml ps
```

Ensure that the `postgres` service is running and has a `healthy` status before proceeding.

## 4. Check Database Status

After synchronizing the source code and starting PostgreSQL, check the Migration status of the local Database.

In the project root directory `community-volunteer-coordinator`, run:

```bash
cd backend
npx prisma migrate status
cd ..
```

This command helps identify which Migrations have been applied and which Migrations have not been applied to the local Database.

Members do not need to create new Migrations because all Migrations have already been set up.

- If there are unapplied Migrations (pending): proceed to Section 5.
- If all Migrations have been applied: proceed to Section 5 to synchronize Prisma Client.
- If a Migration has failed or the Migration history is inconsistent: contact the person responsible for the Database.

> **Note:** Do not reset the Database without authorization.

## 5. Apply Migrations and Synchronize Prisma Client

After completing the safety checks in Section 4, run the following commands in order from the project root directory:

```bash
cd backend
npx prisma validate
npx prisma migrate deploy
npx prisma migrate status
npx prisma generate
```

Ensure that each command executes successfully before running the next one.

| Command                 | Purpose                                                                    |
| ----------------------- | -------------------------------------------------------------------------- |
| `prisma validate`       | Validate the Prisma Schema                                                 |
| `prisma migrate deploy` | Apply existing Migrations in the repository that have not yet been applied |
| `prisma migrate status` | Check the Migration history status                                         |
| `prisma generate`       | Update Prisma Client according to the new Schema                           |

Expected results: 4 Migrations, `Database schema is up to date!`, and Prisma Client is generated successfully.

Do not use `prisma migrate dev` to create new Migrations when only synchronizing code; do not use `prisma migrate reset`, `npm run db:reset`, `prisma db push`, or `docker compose down -v` to resolve synchronization errors.

## 6. Initialize Sample Data (Optional)

If a shared dataset is needed for development/testing, run the following command in the `backend` directory:

```bash
npm run prisma:seed
```

Alternatively, run `npm run db:seed` in the project root directory (only one of the two commands is required).

Seed is intended only for local development/testing Databases. If there is existing test data that needs to be preserved, Seed can be skipped.

Sample accounts when newly created:

| Role        | Email                    | Password |
| ----------- | ------------------------ | -------- |
| Coordinator | coordinator@example.com  | 123456   |
| Coordinator | coordinator2@example.com | 123456   |
| Volunteer   | volunteer1@example.com   | 123456   |
| Volunteer   | volunteer2@example.com   | 123456   |

Volunteer email addresses range from `volunteer1@example.com` to `volunteer10@example.com`.

Seed does not reset the passwords of existing accounts. This password is intended only for local demo data.

## 7. Verify Data After Synchronization

In the `backend` directory, Prisma Studio can be opened using:

```bash
npx prisma studio
```

Alternatively, use the previously configured pgAdmin.

To verify the number of records using SQL, open the Terminal in the project root directory and run:

```bash
docker compose -f docker/docker-compose.yml exec -T postgres psql -U volunteer -d volunteer_event -c "SELECT 'users' AS table_name, COUNT(*) AS total FROM users UNION ALL SELECT 'event_categories', COUNT(*) FROM event_categories UNION ALL SELECT 'skills', COUNT(*) FROM skills UNION ALL SELECT 'events', COUNT(*) FROM events UNION ALL SELECT 'shifts', COUNT(*) FROM shifts UNION ALL SELECT 'volunteer_skills', COUNT(*) FROM volunteer_skills UNION ALL SELECT 'shift_skills_required', COUNT(*) FROM shift_skills_required UNION ALL SELECT 'schedules', COUNT(*) FROM schedules UNION ALL SELECT 'attendances', COUNT(*) FROM attendances;"
```

Expected record counts if the Database was initially empty and Seed was completed:

| Table                 | Number of records |
| --------------------- | ----------------: |
| users                 |                12 |
| event_categories      |                 6 |
| skills                |                10 |
| events                |                 5 |
| shifts                |                10 |
| volunteer_skills      |                30 |
| shift_skills_required |                15 |
| schedules             |                20 |
| attendances           |                10 |
| **Total**             |           **118** |

If the Database already contains data or Seed was not executed, the record counts may differ.

## 8. Verify and Continue Development

In the project root directory (if currently in `backend`, run `cd ..` first):

```bash
npm run codegen
npm run typecheck
npm run dev
```

- Backend: http://localhost:3000/graphql
- Frontend: http://localhost:5173

## 9. Stop and Restart the Database

Stop PostgreSQL when it is no longer in use:

```bash
npm run db:down
```

Restart PostgreSQL when continuing development:

```bash
npm run db:up
```

Data remains stored in the Docker Volume after the Container is stopped.

There is no need to run Migrations or Seed Data again each time the project is started if there are no new Database changes.
