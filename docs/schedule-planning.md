# Schedule planning and waitlists (CVC-48)

Open an upcoming or in-progress event as its coordinator and select **Plan schedules**. The preview reads every future shift in the event, even when the shift table is filtered. **Refresh plan** reloads the preview. Only **Promote** assigns a suggested volunteer, one selection at a time.

## Schedule states

Each volunteer and shift share one schedule row. GraphQL derives `Schedule.state` from two columns.

| State      | isAssigned | waitlistedAt | Effect                                             |
| ---------- | ---------- | ------------ | -------------------------------------------------- |
| ASSIGNED   | true       | null         | Occupies a slot and blocks overlapping assignments |
| WAITLISTED | false      | timestamp    | Eligible for suggestions, ordered by time joined   |
| INACTIVE   | false      | null         | No assignment or waitlist membership               |

The Schedules page uses these states for filters and labels. Only assigned rows contribute to conflicts. Coordinators can edit notes on a waitlisted row and use **Promote** in the planner for assignment.

On **Volunteer shifts**, an active volunteer can apply directly to a shift with an open slot and no time conflict. If the shift lists required skills, direct signup requires at least one match. Volunteers can join the waitlist even when the shift is full or they lack those skills. The planner considers skill coverage across the team when suggesting promotions. **Only available slots** filters by direct signup eligibility. Turn it off to browse full shifts. **Join waitlist for any shift** joins every eligible future shift in the event, including shifts with openings. Repeating a join preserves the original timestamp.

Leaving a waitlist keeps all assignments. Applying or being promoted clears that entry's timestamp and notes, and removes the volunteer from overlapping waitlists across events. Cancelling a signup leaves the row inactive. See the [waitlist API and race test](waitlist.md) for mutation behavior and Bruno setup.

## How to read a plan

All assigned rows occupy slots. Only active assignees contribute to team coverage. The preview shows the active count separately when it differs. An inactive account or an overlapping assignment triggers a warning on that assignment. Conflicts include other events without exposing their roster or shift names. Adjacent shifts are allowed. Times use Vietnam wall time (UTC+7).

| Issue         | Rule                                                                                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SHORT_STAFF   | Active assignees are fewer than the quota. This is one issue per shift, even with several slots missing.                                                 |
| SKILL_GAP     | One issue for each required skill held by no active assignee. Different people can cover different skills.                                               |
| NO_EXPERIENCE | Experience is required and no active assignee has attended a finished shift with PRESENT attendance. An early QR scan for a future shift does not count. |

The planner visits empty shifts first, then orders by start time, more issues, and lower shift ID. It considers active volunteers on each shift's waitlist who have no overlapping assignment. It suggests each volunteer at most once per plan.

A candidate scores one point for filling a slot, one per uncovered skill they hold and one for adding missing experience. Ties favor the earliest waitlist timestamp, then the lowest volunteer ID. After every suggestion the planner recalculates what remains. It stops at capacity or when no candidate can help.

**Open issues** counts current gaps before promotions. **Covered if promoted** describes the projected result. Remaining gaps explain whether the shift is full, the queue lacks eligible people or qualifications, or matching people have conflicts or another suggestion. A full shift can have unresolved gaps. The planner makes no swaps.

Promotion checks event ownership, timing, membership, volunteer activity, capacity and conflicts again. A successful promotion refreshes the plan and shift counts. Signup and QR eligibility rules remain independent of these suggestions.

## Demo walkthrough

Use the [local demo seed](../backend/prisma/README.md) on a disposable database. The planner fixtures run after ordinary schedule generation and are skipped by QR-only refreshes. The four dedicated users stay outside the ordinary fill pool. A completed orientation supplies two historical attendance records.

Sign in as `cvc.demo.coordinator1@example.com`, open **Community tutoring day** and select **Plan schedules**. The two shifts overlap. Pham Nam is already assigned to the teaching workshop and lacks both required skills and prior attendance. The other three volunteers are waitlisted for both shifts.

| Step | Action                                                                                                  | Expected open issues |
| ---- | ------------------------------------------------------------------------------------------------------- | -------------------- |
| 1    | Preview the empty welcome desk and the workshop with two openings, two missing skills and no experience | 5                    |
| 2    | Promote Le Ha, the earliest applicant, to the welcome desk                                              | 4                    |
| 3    | Promote Nguyen Lan to the workshop to cover Leadership, Teaching and experience                         | 1                    |
| 4    | Promote Tran Son, who attended orientation, to fill the last slot                                       | 0                    |

Each promotion clears the other overlapping waitlist entry. To exercise volunteer controls separately, use a fresh volunteer with no conflicts. Join the event, leave one waitlist, then leave the remaining event waitlists. After promotion fills a shift, **Join waitlist** is available to eligible volunteers on that shift.

## Query and verification

```graphql
query PlanEventSchedule($eventId: Int!) {
  planEventSchedule(eventId: $eventId) {
    metrics {
      shiftsConsidered
      assigned
      openSlots
      flaggedAssignments
      openIssues
      suggestions
    }
    shifts {
      shiftId
      shiftName
      assigned
      activeAssigned
      quota
      openSlots
      issues {
        type
        detail
        resolvedBySuggestions
        unresolvedReason
      }
      suggestions {
        volunteerId
        volunteerName
        waitlistedAt
        fixes
      }
      warnings {
        volunteerId
        volunteerName
        inactive
        hasTimeConflict
      }
    }
  }
}
```

Run `npm run test:planner` for UTC and Asia/Ho_Chi_Minh, including the mocked demo walkthrough. Run `npm test` for the full suite. The Bruno schedule-planning folder checks the preview and access restrictions.

## Database compatibility

Use the current migration chain including `20270101102430_add_waitlisted_at`. Existing unassigned rows start inactive. The planner uses `is_assigned` and `waitlisted_at` alongside the existing QR fields. It requires no stored status or plan-run table.

The retired `20261218082206_schedule_status_planning` migration dropped `is_assigned`. If a development database already applied it, use a separate database initialized from the current migrations or restore a pre-migration backup. Removing a migration file cannot restore the column.
