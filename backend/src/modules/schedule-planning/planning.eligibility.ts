import type { PlanShift, PlanVolunteer } from './planning.types.js';

export type EligibilityIssue =
  | { code: 'INACTIVE_VOLUNTEER' }
  | { code: 'MISSING_SKILLS'; skillIds: number[] }
  | { code: 'NO_EXPERIENCE' };

/**
 * Pure hard-rule check. An empty list means the volunteer is eligible.
 * A shift with no required skills has no skill rule.
 */
export function checkEligibility(volunteer: PlanVolunteer, shift: PlanShift): EligibilityIssue[] {
  const issues: EligibilityIssue[] = [];
  if (!volunteer.active) {
    issues.push({ code: 'INACTIVE_VOLUNTEER' });
  }
  const volunteerSkills = new Set(volunteer.skillIds);
  const missingSkills = shift.requiredSkillIds
    .filter((skillId) => !volunteerSkills.has(skillId))
    .sort((a, b) => a - b);

  if (missingSkills.length > 0) {
    issues.push({ code: 'MISSING_SKILLS', skillIds: missingSkills });
  }
  if (shift.expRequired && volunteer.attendedCount < 1) {
    issues.push({ code: 'NO_EXPERIENCE' });
  }
  return issues;
}

export function isEligible(volunteer: PlanVolunteer, shift: PlanShift): boolean {
  return checkEligibility(volunteer, shift).length === 0;
}
