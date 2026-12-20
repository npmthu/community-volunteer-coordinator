# Community Volunteer Coordinator

A volunteer-event web app skeleton built for a small team. It includes a React frontend, an Express/GraphQL API, PostgreSQL through Prisma, and one working health query. Product features are intentionally placeholders.

## Prerequisites

- Node.js 24 (use [nvm](https://github.com/nvm-sh/nvm) or nvm-windows)
- npm (included with Node)
- Docker Desktop or another Docker Compose installation
- Git

## First-time setup

From a fresh clone, run:

```sh
nvm install 24.22.0
nvm use 24.22.0
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

On PowerShell, copy the example files with `Copy-Item .env.example .env`, `Copy-Item backend/.env.example backend/.env`, and `Copy-Item frontend/.env.example frontend/.env`. `npm install` generates Prisma Client and the shared GraphQL types. Open <http://localhost:5173>. The home page requests `health` through Apollo Client and displays the backend status. The API is at <http://localhost:3000/graphql>; `GET /health` is also available.

`npm run db:up` starts only PostgreSQL. The frontend and backend run as local Node processes. Stop them with Ctrl+C; stop the database with `npm run db:down`.

To run the complete stack in Docker instead, use `npm run compose:up` and open <http://localhost:5173>. Use `npm run compose:logs` to follow container logs and `npm run compose:down` to stop the stack. The database volume is preserved when the stack is stopped.

## Run one app at a time

After installing dependencies from the repository root, run app commands from that app's directory:

```sh
cd frontend
npm run dev
npm run build
npm run typecheck
```

```sh
cd backend
npm run dev
npm run build
npm run typecheck
```

The frontend reads its API URLs from `frontend/.env`. The backend reads its database and port settings from `backend/.env`; PostgreSQL must be running for database-backed API operations.

## Common commands

| Command                               | Purpose                                                |
| ------------------------------------- | ------------------------------------------------------ |
| `npm run dev`                         | Run frontend and backend together                      |
| `npm run lint`                        | Lint the repository                                    |
| `npm run format`                      | Format supported files                                 |
| `npm run format:check`                | Check formatting without writing                       |
| `npm run typecheck`                   | Regenerate GraphQL types and typecheck both apps       |
| `npm test`                            | Run unit tests in both apps                            |
| `npm run build`                       | Build frontend and backend                             |
| `npm run codegen`                     | Regenerate typed frontend hooks and backend resolvers  |
| `npm run db:up` / `npm run db:down`   | Start / stop local PostgreSQL                          |
| `npm run compose:up` / `compose:down` | Build and start / stop the full Docker stack           |
| `npm run compose:logs`                | Follow logs from all Docker services                   |
| `npm run db:migrate`                  | Apply Prisma migrations in development                 |
| `npm run db:seed`                     | Add one coordinator and two volunteers                 |
| `npm run db:reset`                    | Reset the local database, apply migrations, and reseed |

Prisma Client and GraphQL types are generated during install. Generated Prisma and GraphQL types are gitignored because they are reproducible from the checked-in schema and operation documents. Root `dev`, `typecheck`, and `build` commands also generate the required types before starting or checking the apps. Update the `.graphql` files, then run `npm run codegen`; do not edit generated output directly.

## Repository map

- `frontend`: Vite/React UI, routing, Redux auth stub, Apollo client, generated hooks, and upload-only Axios client.
- `backend`: Express/Apollo API, schema and resolvers, service/repository modules, Prisma schema/migration/seed.
- `bruno`: local API collection and requests. In Bruno, open the `bruno/` directory as a collection and select the `local` environment.
- `.agent`: coding rules, product context, and task checklists for coding agents.
- `docs`: architecture, team conventions, and the tech stack decision.
- `.github`: pull request and issue templates plus pull request CI.

## Schedule planning demo

Run `npm run db:seed` to create or refresh the **Schedule Planning Demo** REVIEW event. Its date is set three days from the current Vietnam date on every seed run. It has Morning clean-up (10 pending, quota 6), Afternoon clean-up (4 pending, quota 6), Medical tent (2 First Aid qualified pending applicants shared with Morning, plus one applicant without First Aid), First Aid support (quota 5, three qualified and two unqualified pending applicants), and a confirmed volunteer on a shift whose First Aid requirement is added after the confirmation. The coordinator planner should propose three confirmations for First Aid support, identify two ineligible applicants, and report that two more volunteers with First Aid are needed.

On a fresh seeded database, the development password is `123456` for `coordinator@example.com`, `coordinator2@example.com`, and `volunteer1@example.com` through `volunteer10@example.com`. The seed preserves existing accounts and their passwords, so rerunning it does not reset credentials for accounts already in the database.

For Bruno, run `auth/login-coordinator.bru`, then `schedule-planning/01-find-demo-event.bru`, `02-find-demo-shifts.bru`, and `03-plan-success.bru`. The remaining requests exercise successful confirmation, waitlisting and decline, plus duplicate, unknown, stale, locked, ineligible, over-quota, overlap, authorization, unavailable-event and invalid-transition failures. Run `auth/login-volunteer.bru` and `auth/login-other-coordinator.bru` first for their corresponding authorization cases. Apply requests mutate the demo schedules; rerun `npm run db:seed` before each apply request to restore the initial state. The fixtures are local-only; the seed refuses non-local database hosts.

## Troubleshooting

- **Port 5433, 3000, or 5173 is occupied:** stop the other process. For PostgreSQL, set a different `POSTGRES_PORT` in root `.env` and update the host port in `backend/.env`'s `DATABASE_URL` to match.
- **Docker is not running:** start Docker Desktop, then retry `npm run db:up`.
- **Prisma Client is missing:** run `npm run db:generate` from the backend workspace with `npm run prisma:generate --workspace @volunteer-event/backend`, or rerun `npm install`.
- **GraphQL codegen reports no documents:** confirm frontend `.graphql` files live under `frontend/src/` and match the configured glob.
- **Environment validation fails:** ensure the three `.env` files were copied and the backend `DATABASE_URL` matches the local Postgres credentials.

## Checks and collaboration

Before requesting review, run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`. Branch from `main` using `feat/<ticket>-short-name`; open a PR to `main`, get at least one review, and squash merge. Direct pushes to `main` are not part of the team workflow. CI runs the same quality checks on pull requests.
