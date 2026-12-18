import { checkEligibility, type EligibilityIssue } from './planning.eligibility.js';
import type {
  DecisionValidation,
  DecisionViolation,
  PlanChange,
  PlanInput,
  PlanInterval,
  PlanSchedule,
  PlanShift,
  ScheduleStatus,
} from './planning.types.js';

const scheduleKey = (schedule: { volunteerId: number; shiftId: number }) =>
  `${schedule.volunteerId}:${schedule.shiftId}`;

interface TrackedInterval extends PlanInterval {
  label: string;
  shiftIds: number[];
}

export const MAX_WAIVED_SKILLS_PER_SCHEDULE = 1;

export interface ExceptionAllowance {
  volunteerId: number;
  shiftId: number;
  waivedSkillIds?: number[];
  waiveExperience?: boolean;
}

function overlaps(a: PlanInterval, b: PlanInterval): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

function formatEligibilityIssue(issue: EligibilityIssue): string {
  if (issue.code === 'INACTIVE_VOLUNTEER') return 'volunteer is inactive';
  return issue.code === 'MISSING_SKILLS'
    ? `missing skills: ${issue.skillIds.join(', ')}`
    : 'no PRESENT attendance';
}

/**
 * Revalidates a submitted decision set against the current database snapshot.
 * It rejects stale, locked, ineligible, over-quota, and overlapping plans.
 */
export function validateDecisions(
  input: PlanInput,
  decisions: PlanChange[],
  exceptionAllowances: ExceptionAllowance[] = [],
): DecisionValidation {
  const violations: DecisionViolation[] = [];
  const shiftById = new Map(input.shifts.map((shift) => [shift.id, shift]));
  const volunteerById = new Map(input.volunteers.map((volunteer) => [volunteer.id, volunteer]));
  const schedulesByKey = new Map<string, PlanSchedule>(
    input.schedules.map((schedule) => [scheduleKey(schedule), schedule]),
  );
  const consideredShiftIds = new Set(
    input.shifts.filter((shift) => shift.startsAt > input.now).map((shift) => shift.id),
  );
  const allowanceByKey = new Map(
    exceptionAllowances.map((allowance) => [scheduleKey(allowance), allowance]),
  );

  const seenKeys = new Set<string>();
  const appliedChanges = new Map<string, PlanChange>();

  for (const decision of decisions) {
    const key = scheduleKey(decision);
    if (seenKeys.has(key)) {
      violations.push({
        code: 'DUPLICATE_CHANGE',
        shiftIds: [decision.shiftId],
        volunteerIds: [decision.volunteerId],
        facts: [`duplicate decision for ${key}`],
      });
      continue;
    }
    seenKeys.add(key);

    const shift = shiftById.get(decision.shiftId);
    if (!shift) {
      violations.push({
        code: 'UNKNOWN_SCHEDULE',
        shiftIds: [decision.shiftId],
        volunteerIds: [decision.volunteerId],
        facts: [`shift ${decision.shiftId} not found`],
      });
      continue;
    }
    if (!consideredShiftIds.has(shift.id)) {
      violations.push({
        code: 'STARTED_SHIFT',
        shiftIds: [shift.id],
        volunteerIds: [decision.volunteerId],
        facts: [`shift ${shift.id} already started`],
      });
      continue;
    }

    const schedule = schedulesByKey.get(key);
    if (!schedule) {
      violations.push({
        code: 'UNKNOWN_SCHEDULE',
        shiftIds: [shift.id],
        volunteerIds: [decision.volunteerId],
        facts: [`schedule ${key} not found`],
      });
      continue;
    }
    if (schedule.status === 'CONFIRMED') {
      violations.push({
        code: 'LOCKED_CONFIRMED',
        shiftIds: [shift.id],
        volunteerIds: [decision.volunteerId],
        facts: [`schedule ${key} is confirmed and locked`],
      });
      continue;
    }
    if (schedule.status !== 'PENDING' && schedule.status !== 'WAITLISTED') {
      violations.push({
        code: 'UNKNOWN_SCHEDULE',
        shiftIds: [shift.id],
        volunteerIds: [decision.volunteerId],
        facts: [`schedule ${key} is not plannable`],
      });
      continue;
    }
    if (decision.from !== schedule.status) {
      violations.push({
        code: 'STALE_PLAN',
        shiftIds: [shift.id],
        volunteerIds: [decision.volunteerId],
        facts: [`expected ${decision.from}`, `actual ${schedule.status}`],
      });
      continue;
    }
    if (
      (decision.to !== 'CONFIRMED' &&
        decision.to !== 'WAITLISTED' &&
        decision.to !== 'CANCELLED') ||
      decision.to === decision.from
    ) {
      violations.push({
        code: 'INVALID_TRANSITION',
        shiftIds: [shift.id],
        volunteerIds: [decision.volunteerId],
        facts: [`${decision.from} -> ${decision.to}`],
      });
      continue;
    }

    appliedChanges.set(key, decision);
  }

  const finalStatuses = new Map<string, ScheduleStatus>(
    input.schedules.map((schedule) => [scheduleKey(schedule), schedule.status]),
  );
  for (const [key, change] of appliedChanges) {
    finalStatuses.set(key, change.to);
  }

  const confirmedEntries: Array<{ schedule: PlanSchedule; shift: PlanShift }> = [];
  for (const [key, status] of finalStatuses) {
    if (status !== 'CONFIRMED') continue;
    const schedule = schedulesByKey.get(key);
    const shift = schedule ? shiftById.get(schedule.shiftId) : undefined;
    if (schedule && shift) confirmedEntries.push({ schedule, shift });
  }
  confirmedEntries.sort(
    (a, b) => a.schedule.volunteerId - b.schedule.volunteerId || a.shift.id - b.shift.id,
  );

  for (const change of appliedChanges.values()) {
    if (change.to !== 'CONFIRMED') continue;
    const volunteer = volunteerById.get(change.volunteerId);
    const shift = shiftById.get(change.shiftId);
    if (!volunteer || !shift) continue;
    const allowance = allowanceByKey.get(scheduleKey(change));
    const eligibilityIssues = checkEligibility(volunteer, shift).flatMap((issue) => {
      if (!allowance || issue.code === 'INACTIVE_VOLUNTEER') return [issue];
      if (issue.code === 'NO_EXPERIENCE') return allowance.waiveExperience ? [] : [issue];
      if (issue.code !== 'MISSING_SKILLS') return [issue];
      const waived = new Set(allowance.waivedSkillIds ?? []);
      if ((allowance.waivedSkillIds?.length ?? 0) > MAX_WAIVED_SKILLS_PER_SCHEDULE) return [issue];
      const remaining = issue.skillIds.filter((id) => !waived.has(id));
      return remaining.length ? [{ code: 'MISSING_SKILLS' as const, skillIds: remaining }] : [];
    });
    if (eligibilityIssues.length > 0) {
      violations.push({
        code: 'INELIGIBLE_CONFIRMATION',
        shiftIds: [shift.id],
        volunteerIds: [volunteer.id],
        facts: eligibilityIssues.map(formatEligibilityIssue),
      });
    }
  }

  const consideredShifts = input.shifts
    .filter((shift) => consideredShiftIds.has(shift.id))
    .sort((a, b) => a.id - b.id);
  for (const shift of consideredShifts) {
    const confirmed = confirmedEntries.filter((entry) => entry.shift.id === shift.id).length;
    if (confirmed > shift.quota) {
      violations.push({
        code: 'SHIFT_FULL',
        shiftIds: [shift.id],
        volunteerIds: [],
        facts: [`confirmed=${confirmed}`, `quota=${shift.quota}`],
      });
    }
  }

  const intervals = new Map<number, TrackedInterval[]>();
  for (const entry of confirmedEntries) {
    const list = intervals.get(entry.schedule.volunteerId) ?? [];
    list.push({
      volunteerId: entry.schedule.volunteerId,
      startsAt: entry.shift.startsAt,
      endsAt: entry.shift.endsAt,
      label: `shift ${entry.shift.id}`,
      shiftIds: [entry.shift.id],
    });
    intervals.set(entry.schedule.volunteerId, list);
  }
  for (const external of input.externalConfirmed) {
    const list = intervals.get(external.volunteerId) ?? [];
    list.push({
      ...external,
      label: 'external confirmation',
      shiftIds: [],
    });
    intervals.set(external.volunteerId, list);
  }

  for (const volunteerId of [...intervals.keys()].sort((a, b) => a - b)) {
    const list = intervals
      .get(volunteerId)!
      .sort(
        (a, b) =>
          a.startsAt.getTime() - b.startsAt.getTime() ||
          a.endsAt.getTime() - b.endsAt.getTime() ||
          a.label.localeCompare(b.label),
      );
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        if (list[j].startsAt >= list[i].endsAt) break;
        if (!overlaps(list[i], list[j])) continue;
        violations.push({
          code: 'OVERLAP_WITH_CONFIRMED',
          shiftIds: [...new Set([...list[i].shiftIds, ...list[j].shiftIds])].sort((a, b) => a - b),
          volunteerIds: [volunteerId],
          facts: [`${list[i].label} overlaps ${list[j].label}`],
        });
      }
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}
