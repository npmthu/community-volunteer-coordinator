import { checkEligibility, type EligibilityIssue } from './planning.eligibility.js';
import type {
  PlanChange,
  PlanInput,
  PlanInterval,
  PlanIssue,
  PlanResult,
  PlanShift,
  PlanVolunteer,
} from './planning.types.js';

type MutableSchedule = PlanInput['schedules'][number];

function overlaps(a: PlanInterval, b: PlanInterval): boolean {
  return a.startsAt < b.endsAt && b.startsAt < a.endsAt;
}

function sortIntervals(intervals: PlanInterval[]): PlanInterval[] {
  return intervals.sort(
    (a, b) =>
      a.startsAt.getTime() - b.startsAt.getTime() ||
      a.endsAt.getTime() - b.endsAt.getTime() ||
      a.volunteerId - b.volunteerId,
  );
}

function formatEligibilityIssue(issue: EligibilityIssue): string {
  if (issue.code === 'INACTIVE_VOLUNTEER') return 'volunteer is inactive';
  if (issue.code === 'MISSING_SKILLS') {
    return `missing skills: ${issue.skillIds.join(', ')}`;
  }
  return 'no PRESENT attendance';
}

/**
 * Deterministic, database-free planner for one or more REVIEW-mode events.
 *
 * CONFIRMED schedules are locked and started shifts are never changed. Eligible
 * PENDING/WAITLISTED applications are processed in a fixed order; ineligible
 * ones are reported and left undecided.
 */
export function planSchedules(input: PlanInput): PlanResult {
  const shiftById = new Map(input.shifts.map((shift) => [shift.id, shift]));
  const volunteerById = new Map(input.volunteers.map((volunteer) => [volunteer.id, volunteer]));
  const consideredShifts = input.shifts
    .filter((shift) => shift.startsAt > input.now)
    .sort((a, b) => a.id - b.id);
  const consideredShiftIds = new Set(consideredShifts.map((shift) => shift.id));

  const confirmedByShift = new Map<number, number>();
  const initialConfirmedByShift = new Map<number, number>();
  const confirmedByVolunteerInEvent = new Map<string, number>();
  const confirmedIntervals = new Map<number, PlanInterval[]>();

  function addConfirmedInterval(interval: PlanInterval) {
    const intervals = confirmedIntervals.get(interval.volunteerId) ?? [];
    intervals.push(interval);
    confirmedIntervals.set(interval.volunteerId, sortIntervals(intervals));
  }

  for (const schedule of input.schedules) {
    if (schedule.status !== 'CONFIRMED') continue;
    const shift = shiftById.get(schedule.shiftId);
    if (!shift) continue;

    const confirmed = (confirmedByShift.get(shift.id) ?? 0) + 1;
    confirmedByShift.set(shift.id, confirmed);
    initialConfirmedByShift.set(shift.id, confirmed);

    const eventKey = `${shift.eventId}:${schedule.volunteerId}`;
    confirmedByVolunteerInEvent.set(eventKey, (confirmedByVolunteerInEvent.get(eventKey) ?? 0) + 1);
    addConfirmedInterval({
      volunteerId: schedule.volunteerId,
      startsAt: shift.startsAt,
      endsAt: shift.endsAt,
    });
  }

  for (const interval of input.externalConfirmed) {
    addConfirmedInterval(interval);
  }

  const candidates: MutableSchedule[] = input.schedules
    .filter(
      (schedule) =>
        consideredShiftIds.has(schedule.shiftId) &&
        (schedule.status === 'PENDING' || schedule.status === 'WAITLISTED'),
    )
    .sort((a, b) => {
      if (a.appliedAt.getTime() !== b.appliedAt.getTime()) {
        return a.appliedAt.getTime() - b.appliedAt.getTime();
      }
      const aShift = shiftById.get(a.shiftId)!;
      const bShift = shiftById.get(b.shiftId)!;
      const aConfirmed = confirmedByVolunteerInEvent.get(`${aShift.eventId}:${a.volunteerId}`) ?? 0;
      const bConfirmed = confirmedByVolunteerInEvent.get(`${bShift.eventId}:${b.volunteerId}`) ?? 0;
      return aConfirmed - bConfirmed || a.volunteerId - b.volunteerId || a.shiftId - b.shiftId;
    });

  const changes: PlanChange[] = [];
  const issues: PlanIssue[] = [];
  const eligibleApplicantCount = new Map<number, number>();
  let undecided = 0;

  for (const candidate of candidates) {
    const shift = shiftById.get(candidate.shiftId)!;
    const volunteer = volunteerById.get(candidate.volunteerId);

    if (!volunteer) {
      undecided += 1;
      issues.push({
        type: 'INELIGIBLE',
        shiftIds: [shift.id],
        volunteerIds: [candidate.volunteerId],
        facts: [`volunteer ${candidate.volunteerId} not found`],
      });
      continue;
    }

    const eligibilityIssues = checkEligibility(volunteer, shift);
    if (eligibilityIssues.length > 0) {
      undecided += 1;
      issues.push({
        type: 'INELIGIBLE',
        shiftIds: [shift.id],
        volunteerIds: [candidate.volunteerId],
        facts: eligibilityIssues.map(formatEligibilityIssue),
      });
      continue;
    }

    eligibleApplicantCount.set(shift.id, (eligibleApplicantCount.get(shift.id) ?? 0) + 1);

    const confirmed = confirmedByShift.get(shift.id) ?? 0;
    const hasOverlap = (confirmedIntervals.get(candidate.volunteerId) ?? []).some((interval) =>
      overlaps(interval, {
        startsAt: shift.startsAt,
        endsAt: shift.endsAt,
        volunteerId: candidate.volunteerId,
      }),
    );

    if (confirmed < shift.quota && !hasOverlap) {
      const to = 'CONFIRMED';
      changes.push({
        volunteerId: candidate.volunteerId,
        shiftId: shift.id,
        from: candidate.status,
        to,
        reasonCode: candidate.status === 'WAITLISTED' ? 'PROMOTED_FROM_WAITLIST' : 'FIRST_COME',
      });
      confirmedByShift.set(shift.id, confirmed + 1);
      const eventKey = `${shift.eventId}:${candidate.volunteerId}`;
      confirmedByVolunteerInEvent.set(
        eventKey,
        (confirmedByVolunteerInEvent.get(eventKey) ?? 0) + 1,
      );
      addConfirmedInterval({
        volunteerId: candidate.volunteerId,
        startsAt: shift.startsAt,
        endsAt: shift.endsAt,
      });
      continue;
    }

    if (candidate.status === 'PENDING') {
      changes.push({
        volunteerId: candidate.volunteerId,
        shiftId: shift.id,
        from: 'PENDING',
        to: 'WAITLISTED',
        reasonCode: hasOverlap ? 'OVERLAP_WITH_CONFIRMED' : 'SHIFT_FULL',
      });
    }
  }

  for (const shift of consideredShifts) {
    const confirmed = confirmedByShift.get(shift.id) ?? 0;
    const initialConfirmed = initialConfirmedByShift.get(shift.id) ?? 0;
    const eligibleApplicants = eligibleApplicantCount.get(shift.id) ?? 0;
    const availableBefore = Math.max(shift.quota - initialConfirmed, 0);

    if (confirmed < shift.quota) {
      issues.push({
        type: 'SHORTAGE',
        shiftIds: [shift.id],
        volunteerIds: [],
        facts: [`confirmed=${confirmed}`, `quota=${shift.quota}`],
      });
      if (eligibleApplicants === 0) {
        issues.push({
          type: 'NO_ELIGIBLE_APPLICANTS',
          shiftIds: [shift.id],
          volunteerIds: [],
          facts: [`confirmed=${confirmed}`, `quota=${shift.quota}`],
        });
      }
    }

    if (eligibleApplicants > availableBefore) {
      issues.push({
        type: 'CONTENTION',
        shiftIds: [shift.id],
        volunteerIds: [],
        facts: [`eligibleApplicants=${eligibleApplicants}`, `availableSlots=${availableBefore}`],
      });
    }
  }

  return {
    changes,
    issues,
    metrics: {
      shiftsConsidered: consideredShifts.length,
      confirmed: changes.filter((change) => change.to === 'CONFIRMED').length,
      waitlisted: changes.filter((change) => change.to === 'WAITLISTED').length,
      undecided,
      issues: issues.length,
    },
  };
}

export function isPlannableShift(shift: PlanShift, now: Date): boolean {
  return shift.startsAt > now;
}

export function canVolunteerTakeShift(volunteer: PlanVolunteer, shift: PlanShift): boolean {
  return checkEligibility(volunteer, shift).length === 0;
}
