import { describe, expect, it } from 'vitest';
import { planSchedules } from './planSchedules.js';
import type { PlanInput, PlanShift, PlanVolunteer } from './planning.types.js';

const now = new Date('2026-12-18T00:00:00.000Z');

function instant(date: string, time: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - 7 * 60 * 60 * 1000);
}

function shift(id: number, overrides: Partial<PlanShift> = {}): PlanShift {
  return {
    id,
    eventId: 1,
    startsAt: instant('2026-12-19', '09:00'),
    endsAt: instant('2026-12-19', '11:00'),
    quota: 1,
    requiredSkillIds: [],
    expRequired: false,
    ...overrides,
  };
}

function volunteer(id: number, overrides: Partial<PlanVolunteer> = {}): PlanVolunteer {
  return {
    id,
    active: true,
    skillIds: [],
    attendedCount: 1,
    ...overrides,
  };
}

function input(overrides: Partial<PlanInput> = {}): PlanInput {
  return {
    now,
    shifts: [shift(1)],
    volunteers: [volunteer(1), volunteer(2)],
    schedules: [],
    externalConfirmed: [],
    ...overrides,
  };
}

describe('planSchedules', () => {
  it('confirms the first eligible applicant and waitlists the rest', () => {
    const result = planSchedules(
      input({
        schedules: [
          {
            volunteerId: 2,
            shiftId: 1,
            status: 'PENDING',
            appliedAt: new Date('2026-12-17T02:00:00.000Z'),
          },
          {
            volunteerId: 1,
            shiftId: 1,
            status: 'PENDING',
            appliedAt: new Date('2026-12-17T01:00:00.000Z'),
          },
        ],
      }),
    );

    expect(result.changes).toEqual([
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'PENDING',
        to: 'CONFIRMED',
        reasonCode: 'FIRST_COME',
      },
      {
        volunteerId: 2,
        shiftId: 1,
        from: 'PENDING',
        to: 'WAITLISTED',
        reasonCode: 'SHIFT_FULL',
      },
    ]);
    expect(result.issues).toEqual([
      {
        type: 'CONTENTION',
        shiftIds: [1],
        volunteerIds: [],
        facts: ['eligibleApplicants=2', 'availableSlots=1'],
      },
    ]);
    expect(result.metrics).toEqual({
      shiftsConsidered: 1,
      confirmed: 1,
      waitlisted: 1,
      undecided: 0,
      issues: 1,
    });
  });

  it('promotes a waitlisted applicant when a slot is available', () => {
    const result = planSchedules(
      input({
        shifts: [shift(1, { quota: 2 })],
        schedules: [
          {
            volunteerId: 1,
            shiftId: 1,
            status: 'WAITLISTED',
            appliedAt: new Date('2026-12-17T01:00:00.000Z'),
          },
        ],
      }),
    );

    expect(result.changes).toEqual([
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'WAITLISTED',
        to: 'CONFIRMED',
        reasonCode: 'PROMOTED_FROM_WAITLIST',
      },
    ]);
    expect(result.metrics.confirmed).toBe(1);
    expect(result.metrics.waitlisted).toBe(0);
  });

  it('reports ineligible applicants and leaves them undecided', () => {
    const result = planSchedules(
      input({
        shifts: [shift(1, { requiredSkillIds: [9], expRequired: true })],
        volunteers: [volunteer(1, { skillIds: [], attendedCount: 0 })],
        schedules: [
          {
            volunteerId: 1,
            shiftId: 1,
            status: 'PENDING',
            appliedAt: new Date('2026-12-17T01:00:00.000Z'),
          },
        ],
      }),
    );

    expect(result.changes).toEqual([]);
    expect(result.issues).toEqual([
      {
        type: 'INELIGIBLE',
        shiftIds: [1],
        volunteerIds: [1],
        facts: ['missing skills: 9', 'no PRESENT attendance'],
      },
      {
        type: 'SHORTAGE',
        shiftIds: [1],
        volunteerIds: [],
        facts: ['confirmed=0', 'quota=1'],
      },
      {
        type: 'NO_ELIGIBLE_APPLICANTS',
        shiftIds: [1],
        volunteerIds: [],
        facts: ['confirmed=0', 'quota=1'],
      },
    ]);
    expect(result.metrics.undecided).toBe(1);
    expect(result.changes.every((change) => change.to !== 'CANCELLED')).toBe(true);
  });

  it('does not change confirmed schedules or started shifts', () => {
    const started = shift(2, { startsAt: now, endsAt: instant('2026-12-19', '10:00') });
    const result = planSchedules(
      input({
        shifts: [shift(1), started],
        schedules: [
          {
            volunteerId: 1,
            shiftId: 1,
            status: 'CONFIRMED',
            appliedAt: new Date('2026-12-16T01:00:00.000Z'),
          },
          {
            volunteerId: 2,
            shiftId: 2,
            status: 'PENDING',
            appliedAt: new Date('2026-12-17T01:00:00.000Z'),
          },
        ],
      }),
    );

    expect(result.changes).toEqual([]);
    expect(result.metrics.shiftsConsidered).toBe(1);
  });

  it('orders equal appliedAt values by fewer confirmed in the event, then volunteer id', () => {
    const sameTime = new Date('2026-12-17T01:00:00.000Z');
    const result = planSchedules(
      input({
        shifts: [shift(1), shift(2), shift(3)],
        volunteers: [volunteer(1), volunteer(2), volunteer(3)],
        schedules: [
          {
            volunteerId: 1,
            shiftId: 2,
            status: 'CONFIRMED',
            appliedAt: new Date('2026-12-15T01:00:00.000Z'),
          },
          {
            volunteerId: 1,
            shiftId: 3,
            status: 'CONFIRMED',
            appliedAt: new Date('2026-12-15T01:00:00.000Z'),
          },
          {
            volunteerId: 1,
            shiftId: 1,
            status: 'PENDING',
            appliedAt: sameTime,
          },
          {
            volunteerId: 2,
            shiftId: 1,
            status: 'PENDING',
            appliedAt: sameTime,
          },
        ],
      }),
    );

    expect(result.changes.filter((change) => change.to === 'CONFIRMED')).toEqual([
      {
        volunteerId: 2,
        shiftId: 1,
        from: 'PENDING',
        to: 'CONFIRMED',
        reasonCode: 'FIRST_COME',
      },
    ]);
  });

  it('waitlists an applicant overlapping a confirmed shift', () => {
    const overlapping = shift(2, {
      startsAt: instant('2026-12-19', '10:00'),
      endsAt: instant('2026-12-19', '12:00'),
    });
    const result = planSchedules(
      input({
        shifts: [shift(1), overlapping],
        schedules: [
          {
            volunteerId: 1,
            shiftId: 2,
            status: 'CONFIRMED',
            appliedAt: new Date('2026-12-16T01:00:00.000Z'),
          },
          {
            volunteerId: 1,
            shiftId: 1,
            status: 'PENDING',
            appliedAt: new Date('2026-12-17T01:00:00.000Z'),
          },
        ],
      }),
    );

    expect(result.changes).toEqual([
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'PENDING',
        to: 'WAITLISTED',
        reasonCode: 'OVERLAP_WITH_CONFIRMED',
      },
    ]);
    expect(result.issues.some((issue) => issue.type === 'SHORTAGE')).toBe(true);
  });
});
