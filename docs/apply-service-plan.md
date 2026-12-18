# Apply service implementation plan

This is the approved implementation plan for volunteer self-application. Its
implementation is complete in the current working tree; the sections below
record the decisions, scope, and acceptance criteria used.

## Repository baseline before implementation

- Shift CRUD is in `backend/src/modules/shifts/`; schedule CRUD currently lives
  in `backend/src/modules/schedules/schedules.service.ts` and calls Prisma
  directly.
- The GraphQL schedule API exposes `createSchedule`, `updateSchedule`,
  `deleteSchedule`, and `mySchedules`. Its create path rejects an existing
  schedule, and its update path checks quota only. It does not enforce
  application overlap, start-time, event-lifecycle, or user-status rules.
- `Schedule` has a composite `(volunteerId, shiftId)` primary key, a
  `ScheduleStatus` (`PENDING`, `CONFIRMED`, `WAITLISTED`, `CANCELLED`), an
  `appliedAt` timestamp, and `notes`; `Attendance` is keyed to that schedule. A
  cancelled signup can therefore be reactivated without creating a duplicate row.
- Events have `DRAFT`, `UPCOMING`, `IN_PROGRESS`, `COMPLETED`, and `CANCELLED`
  statuses. Shifts have no status field. The current shift docs call stored
  dates/times UTC; the database stores `@db.Date` and `@db.Time` separately.
- `User.status` is persisted, but JWT context carries only identity, role, and
  email. The apply service must read the user record to enforce `ACTIVE`.
- Repositories and service unit tests follow the existing `shifts` module
  pattern. GraphQL codegen is configured at the repository root.

## Decisions to approve before implementation

1. **Shift availability:** no shift `OPEN/CLOSED` field is added. A shift is
   eligible when its event is `UPCOMING` or `IN_PROGRESS` and its start instant
   is still in the future. `DRAFT`, `CANCELLED`, and `COMPLETED` events are not
   eligible. No per-shift close is a known limitation.
2. **Existing coordinator scheduling:** remove all generic schedule mutations
   from GraphQL. Expose only `signUpForShift` and `cancelSignup`; do not add a
   coordinator assignment operation.
3. **Time policy:** interpret stored shift date/time as Vietnam wall-clock
   values (UTC+07:00) using `Date.UTC(...) - 7 hours`, never local-time
   constructors. Keep the database representation unchanged.
4. **Other decisions from the task brief:** volunteer-only self-application;
   half-open overlap intervals (touching endpoints are allowed);
   `CANCEL_DEADLINE_HOURS` is an environment variable defaulting to 24; and
   active signup is idempotent while re-signup reactivates the existing row
   after rerunning all checks.

## Event and seed audit

Coordinators can now create and publish events via event CRUD (`createEvent`,
`updateEvent`) on `main`. The seed also includes `E1` as `UPCOMING`, with the
apply-ready shifts attached to it. Other seeded events intentionally use other
lifecycle states. Adding event CRUD was handled outside this apply-service plan.

## Implementation sequence

### 1. Lock behavior and document it — complete

The approved policy is recorded in `docs/apply.md`. Conflict reasons are
`SHIFT_STARTED`, `SHIFT_FULL`, `TIME_OVERLAP`, `TOO_LATE_TO_CANCEL`, and
`HAS_ATTENDANCE`, returned in GraphQL `extensions.reason` alongside
`extensions.code = CONFLICT`. No `SHIFT_CLOSED` reason exists because shifts
have no close state.

### 2. Add Vietnam-time and overlap primitives

Extend `backend/src/modules/shifts/shifts.time.ts` with helpers that combine the
stored date and time columns into instants using `+07:00`. Inject a `now`
function into the apply service for deterministic behavior. Add a pure overlap
helper using `startA < endB && startB < endA`; compare full instants so
different dates cannot overlap. Do not change the existing persistence format.

### 3. Introduce a schedules repository boundary

Add `backend/src/modules/schedules/schedules.repository.ts`; route new apply
flow persistence through it. Keep it limited to data access:

- Read user status and shift-with-event details.
- Find a schedule by volunteer and shift; reactivate-or-create it and
  deactivate it while saving an optional cancellation note.
- Lock the volunteer row, then the shift row, using PostgreSQL
  `SELECT ... FOR UPDATE` within the same transaction.
- Count active schedules, load the volunteer's active same-day schedules with
  their shift times, check attendance, and list a volunteer's schedules.

Use the existing composite primary key to maintain one schedule row per
volunteer/shift. Keep quota, eligibility, overlap, deadline, and authorization
decisions in the service.

### 4. Implement the apply service flow

Add `backend/src/modules/schedules/apply.service.ts` alongside the existing
CRUD service. Before opening a transaction, check authentication,
VOLUNTEER role, active user status, shift existence, eligible event lifecycle,
shift availability under the approved policy, and that the shift has not
started.

Inside one Prisma transaction, lock the volunteer first and the shift second.
Reload and recheck mutable shift/event eligibility and start time after
locking. Return an already-active row unchanged. Otherwise check quota and
same-day active schedules for overlap, then reactivate the inactive row or
create a row. This lock order serializes both competing applications for one
slot and overlapping applications by one volunteer.

### 5. Implement `cancelSignup`

Require an authenticated active volunteer and operate only on their own
schedule. A missing signup is `NOT_FOUND`; an already inactive signup returns
success unchanged. For an active signup, check the shift start and configured
cancellation deadline and reject cancellation if attendance exists. Deactivate
the schedule and save the optional note in a transaction so its slot becomes
available immediately. Preserve the existing schedule row.

### 6. Expose and integrate the GraphQL operations

Update `backend/src/graphql/schema/schedules.graphql` with the apply mutations
and `myShifts` filter/query, using the repository's current `Int` ID convention
(`shiftId: Int!`). Preserve the existing `schedules`, `schedule`, and
`mySchedules` queries and their CRUD service. Return a schedule with
its shift, event, and attendance status. Keep resolvers thin; convert/validate
IDs at the boundary and delegate policy to the service. Add conflict reason
extensions centrally or use a typed conflict helper. Regenerate resolver types
from the schema; do not edit generated files manually.

The generic schedule mutations were removed from GraphQL. Existing schedule
queries and CRUD service methods were preserved. No coordinator assignment
path was added.

### 7. Tests and completion checks (implementation phase)

Focused unit tests cover time conversion under UTC and Asia/Ho_Chi_Minh
(including Vietnam midnight), overlap boundaries, service rule outcomes,
idempotency, reactivation, cancellation, and transaction lock order. A schema
test proves the only exposed schedule mutations are signup and cancellation.
Backend codegen, typecheck, and the test suite pass. Database-backed
concurrency coverage remains to be run when a test database is available.

## Acceptance criteria

- Only an authenticated, active volunteer can self-apply or cancel their own
  signup.
- Event and shift eligibility follows the approved availability policy;
  started shifts, full shifts, and time overlaps return the specified conflict
  reason.
- Repeated active signup and repeated cancellation are idempotent; re-signup
  reuses the existing composite-key row and reruns all eligibility checks.
- Concurrent requests cannot exceed shift quota or place one volunteer into
  overlapping active shifts.
- Cancellation observes the approved deadline and attendance rules, stores
  its note, and releases capacity.
- GraphQL errors expose `code` and `reason` as specified, and the generated
  resolver types remain in sync with the schema.
