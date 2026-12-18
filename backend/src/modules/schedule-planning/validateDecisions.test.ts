import { describe, expect, it } from 'vitest';
import { planSchedules } from './planSchedules.js';
import { validateDecisions } from './validateDecisions.js';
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
  return { id, active: true, skillIds: [], attendedCount: 1, ...overrides };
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

const appliedAt = new Date('2026-12-17T01:00:00.000Z');

describe('validateDecisions', () => {
  it('accepts planner output', () => {
    const snapshot = input({
      schedules: [
        { volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt },
        { volunteerId: 2, shiftId: 1, status: 'PENDING', appliedAt },
      ],
    });
    const result = validateDecisions(snapshot, planSchedules(snapshot).changes);

    expect(result).toEqual({ valid: true, violations: [] });
  });

  it('rejects a stale plan when the stored status changed', () => {
    const snapshot = input({
      schedules: [{ volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt }],
    });
    const result = validateDecisions(snapshot, [
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'WAITLISTED',
        to: 'CONFIRMED',
        reasonCode: 'PROMOTED_FROM_WAITLIST',
      },
    ]);

    expect(result.valid).toBe(false);
    expect(result.violations.map((violation) => violation.code)).toContain('STALE_PLAN');
  });

  it('rejects changes to confirmed or already-started schedules', () => {
    const started = shift(2, { startsAt: now, endsAt: instant('2026-12-19', '10:00') });
    const snapshot = input({
      shifts: [shift(1), started],
      schedules: [
        { volunteerId: 1, shiftId: 1, status: 'CONFIRMED', appliedAt },
        { volunteerId: 2, shiftId: 2, status: 'PENDING', appliedAt },
      ],
    });
    const result = validateDecisions(snapshot, [
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'CONFIRMED',
        to: 'WAITLISTED',
        reasonCode: 'SHIFT_FULL',
      },
      {
        volunteerId: 2,
        shiftId: 2,
        from: 'PENDING',
        to: 'CONFIRMED',
        reasonCode: 'FIRST_COME',
      },
    ]);

    expect(result.violations.map((violation) => violation.code)).toEqual([
      'LOCKED_CONFIRMED',
      'STARTED_SHIFT',
    ]);
  });

  it('rejects confirmation of an ineligible volunteer', () => {
    const snapshot = input({
      shifts: [shift(1, { expRequired: true })],
      volunteers: [volunteer(1, { attendedCount: 0 })],
      schedules: [{ volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt }],
    });
    const result = validateDecisions(snapshot, [
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'PENDING',
        to: 'CONFIRMED',
        reasonCode: 'FIRST_COME',
      },
    ]);

    expect(result.violations.map((violation) => violation.code)).toEqual([
      'INELIGIBLE_CONFIRMATION',
    ]);
  });

  it('keeps default eligibility behavior and permits only explicitly waived requirements', () => {
    const snapshot = input({
      shifts: [shift(1, { requiredSkillIds: [3, 4], expRequired: true })],
      volunteers: [volunteer(1, { skillIds: [], attendedCount: 0 })],
      schedules: [{ volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt }],
    });
    const decision = [
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'PENDING' as const,
        to: 'CONFIRMED' as const,
        reasonCode: 'FIRST_COME' as const,
      },
    ];

    expect(validateDecisions(snapshot, decision).violations.map((item) => item.code)).toEqual([
      'INELIGIBLE_CONFIRMATION',
    ]);
    expect(
      validateDecisions(snapshot, decision, [
        {
          volunteerId: 1,
          shiftId: 1,
          waivedSkillIds: [3],
          waiveExperience: true,
        },
      ]).violations[0].facts,
    ).toContain('missing skills: 4');
  });

  it('rejects over-quota plans', () => {
    const snapshot = input({
      schedules: [
        { volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt },
        { volunteerId: 2, shiftId: 1, status: 'PENDING', appliedAt },
      ],
    });
    const result = validateDecisions(snapshot, [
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
        to: 'CONFIRMED',
        reasonCode: 'FIRST_COME',
      },
    ]);

    expect(result.violations.map((violation) => violation.code)).toEqual(['SHIFT_FULL']);
    expect(result.violations[0].facts).toEqual(['confirmed=2', 'quota=1']);
  });

  it('rejects overlapping confirmed schedules, including external confirmations', () => {
    const overlapping = shift(2, {
      startsAt: instant('2026-12-19', '10:00'),
      endsAt: instant('2026-12-19', '12:00'),
    });
    const snapshot = input({
      shifts: [shift(1), overlapping],
      schedules: [{ volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt }],
      externalConfirmed: [
        {
          volunteerId: 1,
          startsAt: overlapping.startsAt,
          endsAt: overlapping.endsAt,
        },
      ],
    });
    const result = validateDecisions(snapshot, [
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'PENDING',
        to: 'CONFIRMED',
        reasonCode: 'FIRST_COME',
      },
    ]);

    expect(result.violations.map((violation) => violation.code)).toEqual([
      'OVERLAP_WITH_CONFIRMED',
    ]);
    expect(result.violations[0].facts[0]).toMatch(/overlaps/);
  });

  it('rejects duplicate and no-op decisions', () => {
    const snapshot = input({
      volunteers: [volunteer(1), volunteer(2)],
      schedules: [
        { volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt },
        { volunteerId: 2, shiftId: 1, status: 'PENDING', appliedAt },
      ],
    });
    const decision = {
      volunteerId: 1,
      shiftId: 1,
      from: 'PENDING' as const,
      to: 'CONFIRMED' as const,
      reasonCode: 'FIRST_COME' as const,
    };
    const result = validateDecisions(snapshot, [
      decision,
      decision,
      {
        volunteerId: 2,
        shiftId: 1,
        from: 'PENDING' as const,
        to: 'PENDING' as const,
        reasonCode: 'SHIFT_FULL' as const,
      },
    ]);

    expect(result.violations.map((violation) => violation.code)).toEqual([
      'DUPLICATE_CHANGE',
      'INVALID_TRANSITION',
    ]);
  });
});
