import { checkEligibility } from '../planning.eligibility.js';
import type { PlanInput } from '../planning.types.js';
import { MAX_WAIVED_SKILLS_PER_SCHEDULE } from '../validateDecisions.js';

export interface ExceptionSettings {
  enabled: boolean;
  waivableSkillIds: number[];
  maxExceptions: number;
  waiveExperience: boolean;
}
export function nominateExceptions(settings: ExceptionSettings, planInput: PlanInput) {
  if (!settings.enabled) return [];
  const volunteers = new Map(planInput.volunteers.map((v) => [v.id, v]));
  const shifts = new Map(planInput.shifts.map((s) => [s.id, s]));
  const waivable = new Set(settings.waivableSkillIds);
  return planInput.schedules.filter((schedule) => {
    if (schedule.status !== 'PENDING' && schedule.status !== 'WAITLISTED') return false;
    const volunteer = volunteers.get(schedule.volunteerId);
    const shift = shifts.get(schedule.shiftId);
    if (!volunteer?.active || !shift) return false;
    const issues = checkEligibility(volunteer, shift);
    const missing = issues.find((issue) => issue.code === 'MISSING_SKILLS');
    if (issues.some((issue) => issue.code === 'INACTIVE_VOLUNTEER')) return false;
    const skillIds = missing?.code === 'MISSING_SKILLS' ? missing.skillIds : [];
    if (
      skillIds.length > MAX_WAIVED_SKILLS_PER_SCHEDULE ||
      skillIds.some((id) => !waivable.has(id))
    )
      return false;
    if (issues.some((issue) => issue.code === 'NO_EXPERIENCE') && !settings.waiveExperience)
      return false;
    return issues.length > 0;
  });
}
