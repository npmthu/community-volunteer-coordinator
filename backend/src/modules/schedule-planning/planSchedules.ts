import type { SchedulePlan } from '../../generated/resolver-types.js';
import { fromDbDate, fromDbTime, shiftStartInstant } from '../shifts/shifts.time.js';
import { assignmentWarnings } from './planning.eligibility.js';
import { coverageGaps, suggestForShift } from './planning.suggestions.js';
import type { PlanShift, PlanVolunteer, WaitlistCandidate } from './planning.types.js';

export function planSchedules(
  shifts: PlanShift[],
  volunteers: PlanVolunteer[],
  candidates: WaitlistCandidate[] = [],
): SchedulePlan {
  const roster = new Map<number, PlanVolunteer[]>();
  for (const volunteer of volunteers) {
    for (const shift of volunteer.assignments) {
      const assigned = roster.get(shift.id) ?? [];
      assigned.push(volunteer);
      roster.set(shift.id, assigned);
    }
  }

  const ordered = shifts
    .map((shift) => {
      const assigned = roster.get(shift.id) ?? [];
      const active = assigned.filter((person) => person.active);
      return { shift, assigned, active, gaps: coverageGaps(shift, active) };
    })
    .sort(
      (a, b) =>
        Number(a.assigned.length > 0) - Number(b.assigned.length > 0) ||
        shiftStartInstant(a.shift).getTime() - shiftStartInstant(b.shift).getTime() ||
        b.gaps.length - a.gaps.length ||
        a.shift.id - b.shift.id,
    );

  const used = new Set<number>();
  const coverage = ordered.map(({ shift, assigned, active, gaps }) => {
    // Promotion checks all occupied slots, even when an inactive account leaves a coverage gap.
    const openSlots = Math.max(0, shift.quota - assigned.length);
    const result = suggestForShift(shift, openSlots, gaps, candidates, used);
    for (const suggestion of result.suggestions) used.add(suggestion.volunteerId);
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
      activeAssigned: active.length,
      openSlots,
      warnings: assignmentWarnings(shift, assigned),
      ...result,
    };
  });

  return {
    shifts: coverage,
    metrics: {
      shiftsConsidered: coverage.length,
      assigned: coverage.reduce((total, shift) => total + shift.assigned, 0),
      openSlots: coverage.reduce((total, shift) => total + shift.openSlots, 0),
      flaggedAssignments: coverage.reduce((total, shift) => total + shift.warnings.length, 0),
      openIssues: coverage.reduce((total, shift) => total + shift.issues.length, 0),
      suggestions: coverage.reduce((total, shift) => total + shift.suggestions.length, 0),
    },
  };
}
