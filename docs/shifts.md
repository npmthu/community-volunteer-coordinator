# Shifts

A shift is a dated time slot within an event. The current shift model has no
shift status or cancel operation. Do not treat event statuses as shift statuses.

## GraphQL operations

Shift and event IDs are `Int` values. Shift names use the `shiftName` field.

```graphql
query ShiftsForEvent($eventId: Int!) {
  shifts(eventId: $eventId) {
    id
    eventId
    shiftName
    shiftDate
    startTime
    endTime
    quota
    description
    expRequired
    requiredSkills {
      id
      name
    }
    signedUpCount
    slotsLeft
  }
}
```

```graphql
mutation CreateShift($input: CreateShiftInput!) {
  createShift(input: $input) {
    id
    shiftName
    shiftDate
    startTime
    endTime
    quota
    description
    expRequired
    signedUpCount
    slotsLeft
  }
}
```

The create input requires `eventId`, `shiftName`, `shiftDate`, `startTime`,
`endTime`, and `quota`. `description` and `expRequired` are optional.

```graphql
mutation UpdateShift($id: Int!, $input: UpdateShiftInput!) {
  updateShift(id: $id, input: $input) {
    id
    shiftName
    shiftDate
    startTime
    endTime
    quota
    description
    expRequired
    signedUpCount
    slotsLeft
  }
}
```

```graphql
mutation DeleteShift($id: Int!) {
  deleteShift(id: $id)
}
```

Mutations require the coordinator's user ID in the `x-user-id` request header.
The coordinator must own the event containing the shift.

## Validation and behavior

- `shiftName` is trimmed and must contain 1–100 characters.
- `shiftDate` uses `YYYY-MM-DD` and must fall within the event's inclusive date
  range.
- `startTime` and `endTime` use `HH:mm` in UTC. The end time must be later than
  the start time.
- `quota` must be an integer of at least 1. It cannot be reduced below the
  number of active sign-ups.
- `description` may be null or omitted and is limited to 1,000 characters.
- Shifts cannot be created for completed or cancelled events.
- A shift with any schedule cannot be deleted. The API returns a `CONFLICT`
  error; there is no cancel-shift operation to offer instead.
- Draft-event shifts are only visible to the event's coordinator. Other event
  shifts follow the event's visibility rules.
- `signedUpCount` counts assigned schedules, and `slotsLeft` is the quota minus
  that count, floored at zero.

GraphQL errors use `extensions.code` and a message. Expected codes include
`UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `BAD_USER_INPUT`, and `CONFLICT`.

## Skills

`requiredSkills` is returned by shift queries. Although `skillIds` appears in the
create and update GraphQL inputs, the current shift service does not persist
those input values; do not rely on skill assignment through these mutations yet.
