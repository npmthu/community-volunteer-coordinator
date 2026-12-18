import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  fromDbDate,
  fromDbTime,
  shiftStartInstant,
  toDbDate,
  toDbTime,
} from '../shifts/shifts.time.js';
import { planSchedules } from './planSchedules.js';
import { checkEligibility } from './planning.eligibility.js';
import type { PlanInput, PlanSchedule, PlanShift, PlanVolunteer } from './planning.types.js';
import { validateDecisions } from './validateDecisions.js';

const HOUR = 60 * 60 * 1000;
const now = new Date('2026-12-18T00:00:00.000Z');

const shiftDetailsArb = fc.record({
  eventId: fc.constantFrom(1, 2),
  startHour: fc.integer({ min: 1, max: 20 }),
  duration: fc.integer({ min: 1, max: 3 }),
  quota: fc.integer({ min: 0, max: 2 }),
  requiredSkillIds: fc.subarray([1, 2]),
  expRequired: fc.boolean(),
});

const shiftArb = fc
  .array(shiftDetailsArb, { minLength: 3, maxLength: 3 })
  .map((details): PlanShift[] =>
    details.map((detail, index) => ({
      id: index + 1,
      eventId: detail.eventId,
      startsAt: new Date(now.getTime() + detail.startHour * HOUR),
      endsAt: new Date(now.getTime() + (detail.startHour + detail.duration) * HOUR),
      quota: detail.quota,
      requiredSkillIds: detail.requiredSkillIds,
      expRequired: detail.expRequired,
    })),
  );

const volunteerArb = fc
  .array(
    fc.record({
      skillIds: fc.subarray([1, 2, 3]),
      attendedCount: fc.integer({ min: 0, max: 2 }),
    }),
    { minLength: 4, maxLength: 4 },
  )
  .map((details): PlanVolunteer[] =>
    details.map((detail, index) => ({
      id: index + 1,
      active: true,
      skillIds: detail.skillIds,
      attendedCount: detail.attendedCount,
    })),
  );

const scheduleArb = fc
  .array(
    fc.record({
      volunteerId: fc.integer({ min: 1, max: 4 }),
      shiftId: fc.integer({ min: 1, max: 3 }),
      status: fc.constantFrom('PENDING', 'CONFIRMED', 'WAITLISTED', 'CANCELLED') as fc.Arbitrary<
        PlanSchedule['status']
      >,
      appliedOffset: fc.integer({ min: 0, max: 48 }),
    }),
    { maxLength: 12 },
  )
  .map((raw): PlanSchedule[] => {
    const seen = new Set<string>();
    return raw
      .map((item) => ({
        volunteerId: item.volunteerId,
        shiftId: item.shiftId,
        status: item.status,
        appliedAt: new Date(now.getTime() - item.appliedOffset * HOUR),
      }))
      .filter((schedule) => {
        const key = `${schedule.volunteerId}:${schedule.shiftId}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  });

const externalArb = fc
  .array(
    fc.record({
      volunteerId: fc.integer({ min: 1, max: 4 }),
      startHour: fc.integer({ min: 1, max: 20 }),
      duration: fc.integer({ min: 1, max: 3 }),
    }),
    { maxLength: 3 },
  )
  .map((raw) =>
    raw.map((item) => ({
      volunteerId: item.volunteerId,
      startsAt: new Date(now.getTime() + item.startHour * HOUR),
      endsAt: new Date(now.getTime() + (item.startHour + item.duration) * HOUR),
    })),
  );

const planInputArb = fc
  .record({
    shifts: shiftArb,
    volunteers: volunteerArb,
    schedules: scheduleArb,
    externalConfirmed: externalArb,
  })
  .map((value): PlanInput => ({ now, ...value }));

function reversed(snapshot: PlanInput): PlanInput {
  return {
    ...snapshot,
    shifts: [...snapshot.shifts].reverse(),
    volunteers: [...snapshot.volunteers].reverse(),
    schedules: [...snapshot.schedules].reverse(),
    externalConfirmed: [...snapshot.externalConfirmed].reverse(),
  };
}

describe('schedule planner properties', () => {
  it('only emits valid, hard-rule-respecting changes for valid baselines', () => {
    fc.assert(
      fc.property(planInputArb, (snapshot) => {
        fc.pre(validateDecisions(snapshot, []).valid);

        const result = planSchedules(snapshot);
        const shiftById = new Map(snapshot.shifts.map((shift) => [shift.id, shift]));
        const volunteerById = new Map(
          snapshot.volunteers.map((volunteer) => [volunteer.id, volunteer]),
        );

        for (const change of result.changes) {
          expect(['PENDING', 'WAITLISTED']).toContain(change.from);
          expect(['CONFIRMED', 'WAITLISTED']).toContain(change.to);
          expect(shiftById.get(change.shiftId)!.startsAt.getTime()).toBeGreaterThan(
            snapshot.now.getTime(),
          );
          expect(
            snapshot.schedules.some(
              (schedule) =>
                schedule.volunteerId === change.volunteerId &&
                schedule.shiftId === change.shiftId &&
                schedule.status === change.from,
            ),
          ).toBe(true);

          if (change.to === 'CONFIRMED') {
            const volunteer = volunteerById.get(change.volunteerId)!;
            const shift = shiftById.get(change.shiftId)!;
            expect(checkEligibility(volunteer, shift)).toEqual([]);
          }
        }

        expect(validateDecisions(snapshot, result.changes)).toEqual({
          valid: true,
          violations: [],
        });
      }),
      { numRuns: 100 },
    );
  });

  it('is invariant to the input array order', () => {
    fc.assert(
      fc.property(planInputArb, (snapshot) => {
        expect(planSchedules(reversed(snapshot))).toEqual(planSchedules(snapshot));
      }),
      { numRuns: 100 },
    );
  });

  it('uses UTC+7 wall-clock instants regardless of the process timezone', () => {
    const pad = (value: number) => String(value).padStart(2, '0');
    fc.assert(
      fc.property(
        fc.integer({ min: 2026, max: 2030 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 28 }),
        fc.integer({ min: 0, max: 23 }),
        fc.integer({ min: 0, max: 59 }),
        (year, month, day, hour, minute) => {
          const date = `${year}-${pad(month)}-${pad(day)}`;
          const time = `${pad(hour)}:${pad(minute)}`;
          const wallClockUtc = Date.UTC(year, month - 1, day, hour, minute);
          const expected = new Date(wallClockUtc - 7 * HOUR).toISOString();

          const shiftDate = toDbDate(date);
          const startTime = toDbTime(time);
          const endTime = toDbTime(time);

          expect(shiftStartInstant({ shiftDate, startTime, endTime }).toISOString()).toBe(expected);
          expect(fromDbDate(shiftDate)).toBe(date);
          expect(fromDbTime(startTime)).toBe(time);
        },
      ),
      { numRuns: 100 },
    );
  });
});
