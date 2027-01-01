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
import type { PlanShift, PlanVolunteer } from './planning.types.js';

const HOUR = 60 * 60 * 1000;

describe('schedule planner properties', () => {
  it('keeps counts and warnings stable regardless of input order', () => {
    const shifts: PlanShift[] = [1, 2, 3].map((id) => ({
      id,
      shiftName: String(id),
      shiftDate: toDbDate('2027-01-01'),
      startTime: toDbTime('09:00'),
      endTime: toDbTime('11:00'),
      requiredSkills: [{ id: 1, name: 'First Aid' }],
      expRequired: true,
      quota: id,
    }));
    const volunteers = fc
      .array(
        fc.record({
          assignments: fc.subarray(shifts),
          skillIds: fc.subarray([1, 2]),
          active: fc.boolean(),
          attendedCount: fc.integer({ min: 0, max: 2 }),
        }),
      )
      .map((rows): PlanVolunteer[] =>
        rows.map((row, id) => ({
          ...row,
          id,
          fullName: String(id),
        })),
      );

    fc.assert(
      fc.property(volunteers, (roster) => {
        const plan = planSchedules(shifts, roster);
        expect(planSchedules([...shifts].reverse(), [...roster].reverse())).toEqual(plan);
        expect(plan.metrics.assigned).toBe(
          roster.reduce((sum, row) => sum + row.assignments.length, 0),
        );
        for (const row of plan.shifts) {
          expect(row.openSlots).toBe(Math.max(row.quota - row.assigned, 0));
          expect(row.warnings.length).toBeLessThanOrEqual(row.assigned);
        }
      }),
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
