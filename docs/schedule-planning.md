# Schedule planning (CVC-48)

REVIEW-mode events collect applications as `PENDING`. A coordinator can preview
a deterministic plan and then apply a reviewed decision set.

## Scope

- Only the event's coordinator can plan.
- Only `REVIEW` events in `UPCOMING` or `IN_PROGRESS` are plannable.
- `CONFIRMED` schedules are locked. Shifts that have already started are never
  changed.
- Only `PENDING` and `WAITLISTED` applications are considered. Ineligible
  applications are reported as `INELIGIBLE` issues and left undecided; the
  planner never auto-cancels them.
- Hard eligibility: all required shift skills plus at least one `PRESENT`
  attendance when `expRequired` is set.
- Confirmed schedules also respect shift quota and must not overlap other
  confirmed shifts (including confirmations in other events).

## Ordering

Applications are ordered by `appliedAt` ascending, then by the number of
`CONFIRMED` schedules the volunteer already has in that event (fewer first),
then by `volunteerId` ascending. A waitlisted application promoted into a free
slot records `PROMOTED_FROM_WAITLIST`; a pending application that takes a free
slot records `FIRST_COME`. Pending applications that cannot be confirmed become
`WAITLISTED` with `SHIFT_FULL` or `OVERLAP_WITH_CONFIRMED`.
If a coordinator manually waitlists an application that the planner would have
confirmed, the applied change is labeled `COORDINATOR_REVIEW`.

## GraphQL

```graphql
query PlanEventSchedule($eventId: Int!) {
  planEventSchedule(eventId: $eventId) {
    changes {
      volunteerId
      shiftId
      from
      to
      reasonCode
    }
    issues {
      type
      shiftIds
      volunteerIds
      facts
    }
    metrics {
      shiftsConsidered
      confirmed
      waitlisted
      undecided
      issues
    }
  }
}

mutation ApplySchedulePlan($eventId: Int!, $decisions: [PlanDecisionInput!]!) {
  applySchedulePlan(eventId: $eventId, decisions: $decisions) {
    changes {
      volunteerId
      shiftId
      from
      to
      reasonCode
    }
    metrics {
      confirmed
      waitlisted
    }
  }
}
```

The mutation response contains only the decisions that were submitted and
applied; it does not re-run the preview and report unsubmitted recommendations.
Each decision must include the `from` status shown by the preview. The server
locks the involved users and shifts (ascending id order), reloads the current
snapshot, and revalidates every decision before writing. A changed status,
ineligible confirmation, over-quota shift, overlap, duplicate decision, or
change to a confirmed/started schedule fails the whole transaction with
`extensions.code = BAD_USER_INPUT` and a specific `extensions.reason` such as
`STALE_PLAN`, `INELIGIBLE_CONFIRMATION`, `SHIFT_FULL`, `OVERLAP_WITH_CONFIRMED`,
`LOCKED_CONFIRMED`, or `STARTED_SHIFT`.

## Verification

```bash
npm run test:planner
```

The planner property tests run under both `TZ=UTC` and
`TZ=Asia/Ho_Chi_Minh`. Shift dates and times are interpreted as Vietnam
wall-clock time (UTC+7) via `Date.UTC(...) - 7h`, never via local-time
constructors.
