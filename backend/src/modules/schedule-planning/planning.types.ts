export type ScheduleStatus = 'PENDING' | 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';

export interface PlanShift {
  id: number;
  eventId: number;
  startsAt: Date;
  endsAt: Date;
  quota: number;
  requiredSkillIds: number[];
  expRequired: boolean;
}

export interface PlanVolunteer {
  id: number;
  active: boolean;
  skillIds: number[];
  attendedCount: number;
}

export interface PlanSchedule {
  volunteerId: number;
  shiftId: number;
  status: ScheduleStatus;
  appliedAt: Date;
}

export interface PlanInterval {
  volunteerId: number;
  startsAt: Date;
  endsAt: Date;
}

export interface PlanInput {
  now: Date;
  shifts: PlanShift[];
  volunteers: PlanVolunteer[];
  schedules: PlanSchedule[];
  externalConfirmed: PlanInterval[];
}

export type ReasonCode =
  | 'FIRST_COME'
  | 'SHIFT_FULL'
  | 'OVERLAP_WITH_CONFIRMED'
  | 'PROMOTED_FROM_WAITLIST'
  | 'COORDINATOR_REVIEW';

export interface PlanChange {
  volunteerId: number;
  shiftId: number;
  from: ScheduleStatus;
  to: ScheduleStatus;
  reasonCode: ReasonCode;
}

export type IssueType = 'SHORTAGE' | 'NO_ELIGIBLE_APPLICANTS' | 'CONTENTION' | 'INELIGIBLE';

export interface PlanIssue {
  type: IssueType;
  shiftIds: number[];
  volunteerIds: number[];
  facts: string[];
}

export interface PlanMetrics {
  shiftsConsidered: number;
  confirmed: number;
  waitlisted: number;
  undecided: number;
  issues: number;
}

export interface PlanResult {
  changes: PlanChange[];
  issues: PlanIssue[];
  metrics: PlanMetrics;
}

export type DecisionViolationCode =
  | 'UNKNOWN_SCHEDULE'
  | 'DUPLICATE_CHANGE'
  | 'LOCKED_CONFIRMED'
  | 'STARTED_SHIFT'
  | 'STALE_PLAN'
  | 'INVALID_TRANSITION'
  | 'INELIGIBLE_CONFIRMATION'
  | 'SHIFT_FULL'
  | 'OVERLAP_WITH_CONFIRMED';

export interface DecisionViolation {
  code: DecisionViolationCode;
  shiftIds: number[];
  volunteerIds: number[];
  facts: string[];
}

export interface DecisionValidation {
  valid: boolean;
  violations: DecisionViolation[];
}
