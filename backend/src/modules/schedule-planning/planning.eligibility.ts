import type { PlanShift, PlanVolunteer } from './planning.types.js';

/** These checks inform the coordinator without changing who may sign up or check in. */
export function checkEligibility(volunteer: PlanVolunteer, shift: PlanShift) {
  const volunteerSkills = new Set(volunteer.skillIds);
  return {
    inactive: !volunteer.active,
    missingSkills: shift.requiredSkills
      .filter((skill) => !volunteerSkills.has(skill.id))
      .map((skill) => skill.name)
      .sort(),
    needsExperience: shift.expRequired && volunteer.attendedCount < 1,
  };
}
