# Waitlist API

Volunteers with active accounts can join a shift or every eligible shift in an upcoming or in-progress event. Full shifts accept waitlist entries. Joining an event skips started shifts, existing assignments, existing waitlist entries and conflicts with assigned shifts across events.

- `joinShiftWaitlist(shiftId)` preserves the original timestamp on repeats. The volunteer receives `ALREADY_ASSIGNED` or `TIME_OVERLAP` for an ineligible assignment.
- `joinEventWaitlist(eventId)` and `leaveEventWaitlist(eventId)` return just the changed schedules. An empty list is a successful result.
- `leaveShiftWaitlist(shiftId)` clears a waitlisted entry. An existing assigned or inactive row is returned unchanged. A missing schedule yields `NOT_FOUND`. Leaving is allowed after the shift starts or the event closes.
- `promoteFromWaitlist(shiftId, volunteerId)` requires the owning coordinator, a future shift and an active waitlisted volunteer. Promotion checks capacity and time conflicts before assigning the volunteer and clearing overlapping waitlists.

## Run the database race test locally

The Vitest suite skips the single integration test unless `TEST_DATABASE_URL` is set. Use a dedicated disposable PostgreSQL database with the default public schema and at least two available connections. The test creates uniquely named fixtures and removes them in a cleanup block. No API server or demo seed is needed.

From the repository root with dependencies installed, export the test database URL in your shell. Run the following commands against that test database only. The migration step applies the repository migrations, including `20270101102430_add_waitlisted_at`.

```sh
(
  set -eu
  export DATABASE_URL="${TEST_DATABASE_URL:?Set TEST_DATABASE_URL to a disposable PostgreSQL database}"
  (cd backend && ../node_modules/.bin/prisma migrate deploy)
  npm run db:generate
  npm run codegen
  npm run test --workspace backend -- src/modules/schedules/waitlist.integration.test.ts
)
```

The test synchronizes two real transactions immediately before their user locks. Each race has a one-slot shift. Two promotions of the same volunteer must produce one assignment and one `NOT_WAITLISTED` error. A promotion racing a different volunteer's direct signup must produce one assignment and one `SHIFT_FULL` error. Both races verify the winning volunteer in PostgreSQL.

For CI, provision a fresh PostgreSQL service, wait for readiness, set the two URLs to that database, and deploy migrations before `npm test`. The standard test command already discovers the integration test.

## Run the Bruno requests

Open `bruno/` and select a copy of the local environment. Use a disposable event and a fresh active volunteer. The run assigns the volunteer and may clear overlapping waitlists across events.

1. Set `baseUrl`, `coordinatorEmail` and `volunteerEmail`. Set `coordinatorPassword` and `volunteerPassword` as secrets.
2. Add numeric environment variables `waitlistEventId` for an open event owned by the coordinator and `waitlistShiftId` for a future shift in it with a free slot. A second eligible shift lets you check a nonempty event leave.
3. Run the **Waitlist** folder in sequence. Login saves both tokens and the volunteer ID for this run. Requests 02–06 join the event, leave one shift, leave the rest, rejoin the target shift and promote the volunteer.
4. Requests 07–11 expect errors. The assigned volunteer cannot rejoin the shift (`ALREADY_ASSIGNED`) and the coordinator cannot promote them twice (`NOT_WAITLISTED`). The remaining requests check volunteer-only access and missing authentication.
