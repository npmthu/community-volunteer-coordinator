# Schedule planning (CVC-48)

Open an upcoming or in-progress event as its coordinator and select **Plan schedules**.
The preview shows staffing for all shifts that have yet to start, even when the
shift table is filtered. **Refresh plan** reads the latest assignments.

## What counts

- Each schedule with `isAssigned: true` occupies one slot. A volunteer assigned to
  two shifts counts twice. Cancelled and unassigned rows are excluded.
- Open slots are the sum of each shift's remaining capacity, with a minimum of
  zero per shift.
- An assignment is flagged once if the volunteer is inactive, lacks a required
  skill, has no `PRESENT` attendance on a finished shift when experience is
  required, or has an overlapping assignment. An early QR scan cannot satisfy
  the experience requirement for its own shift. Adjacent shifts are allowed.
- A conflict can involve another event. The preview only identifies the
  assignment in the coordinator's event.
- Times use the same Vietnam wall clock (UTC+7) as signup and QR check-in.

Warnings are advisory. The query never writes schedules, changes eligibility
for signup or QR check-in, or sends volunteer data to an external service.
Use the existing schedule controls to change assignments.

## API

```graphql
query PlanEventSchedule($eventId: Int!) {
  planEventSchedule(eventId: $eventId) {
    metrics {
      shiftsConsidered
      assigned
      openSlots
      flaggedAssignments
    }
    shifts {
      shiftId
      shiftName
      assigned
      quota
      openSlots
      warnings {
        volunteerId
        volunteerName
        inactive
        missingSkills
        needsExperience
        hasTimeConflict
      }
    }
  }
}
```

## Verification

Run `npm run test:planner` for the backend tests in UTC and Asia/Ho_Chi_Minh.
Run `npm test` for the full suite, including the preview UI.

For a manual check, use the [local demo seed](../backend/prisma/README.md).
In Bruno, select the local environment and run the schedule-planning folder in
order. The first request logs in with three fresh demo accounts. The remaining
requests check the preview and access restrictions.

The planner uses main's existing migrations. If a development database previously
applied `20261218082206_schedule_status_planning`, that migration dropped
`is_assigned`. Use a separate database initialized from the current migrations
or restore a pre-migration backup. Removing the migration file does not revert
a database that already applied it.
