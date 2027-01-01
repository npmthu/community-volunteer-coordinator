import { overlaps } from '../shifts/shifts.time.js';
import type { PlanShift, PlanVolunteer } from './planning.types.js';

export function assignmentWarnings(shift: PlanShift, assigned: PlanVolunteer[]) {
  return assigned
    .map((person) => ({
      volunteerId: person.id,
      volunteerName: person.fullName,
      inactive: !person.active,
      hasTimeConflict: person.assignments.some(
        (other) => other.id !== shift.id && overlaps(shift, other),
      ),
    }))
    .filter((warning) => warning.inactive || warning.hasTimeConflict)
    .sort((a, b) => a.volunteerId - b.volunteerId);
}
