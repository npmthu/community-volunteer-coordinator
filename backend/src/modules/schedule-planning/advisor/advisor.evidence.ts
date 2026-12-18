import type { PlanInput, PlanIssue } from '../planning.types.js';

export const EVIDENCE_TYPES = [
  'HOLDS_SKILL',
  'MISSING_SKILL',
  'ATTENDED_COUNT',
  'ATTENDED_CATEGORIES',
  'APPLIED_ORDER',
  'OTHER_APPLICATIONS',
  'CONFIRMED_IN_EVENT',
] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];
export type EvidenceItem = {
  id: string;
  type: EvidenceType;
  volunteer: string;
  shift?: string;
  text: string;
};

export function pseudonymize(input: PlanInput) {
  const mapping = Object.fromEntries(
    [...input.volunteers].sort((a, b) => a.id - b.id).map((v, i) => [`V${i + 1}`, v.id]),
  );
  const shiftIds = [...input.shifts].sort((a, b) => a.id - b.id);
  const shifts = Object.fromEntries(
    shiftIds.map((s, i) => [
      `S${i + 1}`,
      {
        quota: s.quota,
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt.toISOString(),
        requiredSkillIds: [...s.requiredSkillIds],
        expRequired: s.expRequired,
      },
    ]),
  );
  return {
    mapping,
    input: {
      volunteers: Object.keys(mapping).map((id) => ({ id })),
      shifts,
      schedules: input.schedules.map((s) => ({
        volunteer: `V${Object.keys(mapping).findIndex((id) => mapping[id] === s.volunteerId) + 1}`,
        shift: `S${shiftIds.findIndex((row) => row.id === s.shiftId) + 1}`,
        status: s.status,
        appliedAt: s.appliedAt.toISOString(),
      })),
      issues: [] as PlanIssue[],
    },
  };
}

export function buildEvidence(input: PlanInput): EvidenceItem[] {
  const { mapping } = pseudonymize(input);
  const result: EvidenceItem[] = [];
  const push = (type: EvidenceType, volunteerId: number, text: string, shiftId?: number) =>
    result.push({
      id: `E${result.length + 1}`,
      type,
      volunteer: Object.keys(mapping).find((key) => mapping[key] === volunteerId)!,
      ...(shiftId === undefined
        ? {}
        : { shift: `S${input.shifts.findIndex((s) => s.id === shiftId) + 1}` }),
      text,
    });
  const orderedSchedules = [...input.schedules].sort(
    (a, b) =>
      a.appliedAt.getTime() - b.appliedAt.getTime() ||
      a.volunteerId - b.volunteerId ||
      a.shiftId - b.shiftId,
  );
  for (const [scheduleIndex, schedule] of orderedSchedules.entries()) {
    push(
      'APPLIED_ORDER',
      schedule.volunteerId,
      `Application order ${scheduleIndex + 1}.`,
      schedule.shiftId,
    );
    if (schedule.status === 'CONFIRMED')
      push(
        'CONFIRMED_IN_EVENT',
        schedule.volunteerId,
        'Already confirmed in this event.',
        schedule.shiftId,
      );
  }
  for (const volunteer of [...input.volunteers].sort((a, b) => a.id - b.id))
    push(
      'ATTENDED_COUNT',
      volunteer.id,
      `${volunteer.attendedCount} shifts attended with PRESENT status.`,
    );
  return result;
}

export function mapAdvisorInput(
  input: PlanInput,
  issues: PlanIssue[],
  coordinatorPreference: string | null,
) {
  const safe = pseudonymize(input);
  const volunteerId = (id: number) =>
    Object.keys(safe.mapping).find((key) => safe.mapping[key] === id)!;
  return {
    volunteers: safe.input.volunteers,
    shifts: safe.input.shifts,
    schedules: safe.input.schedules,
    issues: issues.map((issue) => ({
      type: issue.type,
      shifts: issue.shiftIds.map((id) => `S${input.shifts.findIndex((s) => s.id === id) + 1}`),
      volunteers: issue.volunteerIds.map(volunteerId),
      facts: issue.facts.map((_, index) => `Issue evidence ${index + 1}.`),
    })),
    evidence: buildEvidence(input),
    coordinatorPreference: (coordinatorPreference ?? '').slice(0, 300),
  };
}
