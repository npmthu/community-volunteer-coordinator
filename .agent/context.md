# Product context

The product helps communities organize volunteer events with a campaign-style presentation inspired by fundraising sites.

## Glossary

- **Event**: a volunteer campaign.
- **Shift**: a time slot within an event.
- **Shift assignment**: one volunteer's sign-up for one shift.
- **Attendance**: whether an assigned volunteer showed up.

## Data relationships

- A user can coordinate events and volunteer for shifts.
- An event has many shifts.
- A shift has many shift assignments; each assignment links one user to one shift.
- An attendance record belongs to one shift assignment.
- `(shift_id, user_id)` is unique. Counts are derived from related rows, never stored.
