# Volunteer shift signup

## Decisions and current limitations

- Only authenticated users with the `VOLUNTEER` role and active database status
  can apply or cancel their own signup.
- There is no per-shift `OPEN`/`CLOSED` state. This feature does not add one;
  an eligible shift belongs to an `UPCOMING` or `IN_PROGRESS` event and has a
  future start time. A coordinator therefore cannot close one shift
  independently. This is a known limitation.
- Draft, cancelled, and completed events are not available for signup.
- Stored dates and times represent Vietnam wall-clock time (UTC+07:00). Code
  converts them to instants with `Date.UTC(...) - 7 hours`; it must not use local
  time constructors.
- Overlap uses half-open intervals: `startA < endB && startB < endA`. A shift
  ending when another starts is allowed.
- Active signup is idempotent. Re-signup reuses the existing schedule row and
  rechecks all eligibility rules.
- `CANCEL_DEADLINE_HOURS` controls cancellation cutoff and defaults to 24. Set
  it to `0` to allow cancellation any time before the shift starts. Signup
  cannot be cancelled after the shift starts or if attendance exists.
- Schedule GraphQL mutations are limited to `signUpForShift` and
  `cancelSignup`. Coordinator assignment is not part of this flow.

## Event publishing and seed data audit

The current event module exposes only an `events` query. It has no event CRUD
mutations and no `DRAFT` to `UPCOMING` publish operation. Signup therefore
relies on events already being published through seed data or another existing
administrative path; adding event CRUD is outside this feature.

The seed includes an eligible `UPCOMING` event `E1` (Community Clean-up), and
the apply-ready shifts belong to it. Other fixture events intentionally retain
`IN_PROGRESS`, `COMPLETED`, `DRAFT`, and `CANCELLED` statuses to support
lifecycle coverage; not every fixture event is `UPCOMING`.

## GraphQL operations

```graphql
mutation SignUp($shiftId: Int!) {
  signUpForShift(shiftId: $shiftId) {
    shiftId
    isAssigned
    attendanceStatus
  }
}
```

```graphql
mutation CancelSignup($shiftId: Int!, $note: String) {
  cancelSignup(shiftId: $shiftId, note: $note) {
    shiftId
    isAssigned
    notes
  }
}
```

Expected conflict errors include `extensions.code = CONFLICT` and a `reason`:
`SHIFT_FULL`, `TIME_OVERLAP`, `SHIFT_STARTED`, `TOO_LATE_TO_CANCEL`, or
`HAS_ATTENDANCE`.
