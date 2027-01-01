import type { AssignmentWarning, SchedulePlan } from '../../generated/resolver-types.js';
import { fromDbDate, fromDbTime, overlaps, shiftStartInstant } from '../shifts/shifts.time.js';
import { checkEligibility } from './planning.eligibility.js';
import type { PlanShift, PlanVolunteer } from './planning.types.js';

export function planSchedules(shifts: PlanShift[], volunteers: PlanVolunteer[]): SchedulePlan {
  const roster = new Map<number, PlanVolunteer[]>();
  for (const volunteer of volunteers) {
    for (const shift of volunteer.assignments) {
      const assigned = roster.get(shift.id) ?? [];
      assigned.push(volunteer);
      roster.set(shift.id, assigned);
    }
  }

  const coverage = [...shifts]
    .sort((a, b) => shiftStartInstant(a).getTime() - shiftStartInstant(b).getTime() || a.id - b.id)
    .map((shift) => {
      const assigned = roster.get(shift.id) ?? [];
      const warnings: AssignmentWarning[] = [];

      for (const volunteer of assigned) {
        const eligibility = checkEligibility(volunteer, shift);
        const hasTimeConflict = volunteer.assignments.some(
          (other) => other.id !== shift.id && overlaps(other, shift),
        );
        if (
          eligibility.inactive ||
          eligibility.missingSkills.length ||
          eligibility.needsExperience ||
          hasTimeConflict
        ) {
          warnings.push({
            volunteerId: volunteer.id,
            volunteerName: volunteer.fullName,
            ...eligibility,
            hasTimeConflict,
          });
        }
      }

      return {
        shiftId: shift.id,
        shiftName: shift.shiftName,
        shiftDate: fromDbDate(shift.shiftDate),
        startTime: fromDbTime(shift.startTime),
        endTime: fromDbTime(shift.endTime),
        requiredSkills: shift.requiredSkills.map((skill) => skill.name).sort(),
        expRequired: shift.expRequired,
        quota: shift.quota,
        assigned: assigned.length,
        openSlots: Math.max(0, shift.quota - assigned.length),
        warnings: warnings.sort((a, b) => a.volunteerId - b.volunteerId),
      };
    });

  return {
    shifts: coverage,
    metrics: {
      shiftsConsidered: coverage.length,
      assigned: coverage.reduce((total, shift) => total + shift.assigned, 0),
      openSlots: coverage.reduce((total, shift) => total + shift.openSlots, 0),
      flaggedAssignments: coverage.reduce((total, shift) => total + shift.warnings.length, 0),
    },
  };
}
