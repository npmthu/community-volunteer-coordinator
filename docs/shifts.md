# Shift CRUD

Shifts are time slots inside an event. They use UTC date/time strings and carry a volunteer quota.

## Status rules

| Status    | Allowed transitions                 |
| --------- | ----------------------------------- |
| OPEN      | OPEN -> CLOSED, OPEN -> CANCELLED   |
| CLOSED    | CLOSED -> OPEN, CLOSED -> CANCELLED |
| CANCELLED | No edits allowed                    |

Cancelled is terminal. A shift with schedules cannot be deleted; cancel it instead.

## GraphQL examples

```graphql
query ActiveEventShifts {
  shifts(eventId: "active-community-drive") {
    id
    name
    shiftDate
    startTime
    endTime
    quota
    status
    signedUpCount
    slotsLeft
  }
}
```

```graphql
mutation CreateShift {
  createShift(
    input: {
      eventId: "active-community-drive"
      name: "Late Afternoon Sort"
      shiftDate: "2026-12-14"
      startTime: "15:00"
      endTime: "18:00"
      quota: 6
    }
  ) {
    id
    status
  }
}
```

Set `x-user-id` to the coordinator's user ID for mutations.

## Validation rules

- Names are 1-100 characters.
- Dates use `YYYY-MM-DD`.
- Times use `HH:mm` in UTC.
- End time must be later than start time.
- Quota must be at least 1.
- Shift dates must fall within the event date range.
- Quota cannot be lower than the active sign-up count.
