import { describe, expect, it } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import { planSchedules } from './planSchedules.js';
import type { PlanShift, PlanVolunteer } from './planning.types.js';

const shift: PlanShift = {
  id: 1,
  shiftName: 'Medical tent',
  shiftDate: toDbDate('2027-01-02'),
  startTime: toDbTime('09:00'),
  endTime: toDbTime('11:00'),
  quota: 2,
  requiredSkills: [{ id: 4, name: 'First Aid' }],
  expRequired: true,
};

const volunteer: PlanVolunteer = {
  id: 7,
  fullName: 'An',
  active: true,
  skillIds: [4],
  attendedCount: 1,
  assignments: [shift],
};

describe('planSchedules', () => {
  it('counts flagged assignments toward quota and counts each only once', () => {
    const result = planSchedules(
      [shift],
      [{ ...volunteer, active: false, skillIds: [], attendedCount: 0 }],
    );

    expect(result.metrics).toEqual({
      shiftsConsidered: 1,
      assigned: 1,
      openSlots: 1,
      flaggedAssignments: 1,
    });
    expect(result.shifts[0].warnings).toEqual([
      {
        volunteerId: 7,
        volunteerName: 'An',
        missingSkills: ['First Aid'],
        needsExperience: true,
        inactive: true,
        hasTimeConflict: false,
      },
    ]);
  });

  it('identifies overlaps without exposing details of other events', () => {
    const other = { ...shift, id: 2, shiftName: 'External shift', startTime: toDbTime('10:59') };
    const result = planSchedules([shift], [{ ...volunteer, assignments: [shift, other] }]);
    expect(result.shifts).toHaveLength(1);
    expect(result.shifts[0].warnings[0].hasTimeConflict).toBe(true);
    expect(JSON.stringify(result)).not.toContain(other.shiftName);
  });

  it('allows adjacent shifts and reports every shift including empty ones', () => {
    const next = { ...shift, id: 2, startTime: shift.endTime, endTime: toDbTime('12:00') };
    const empty = { ...shift, id: 3 };
    const result = planSchedules(
      [next, empty, shift],
      [{ ...volunteer, assignments: [next, shift] }],
    );
    expect(result.shifts.map((row) => [row.shiftId, row.openSlots])).toEqual([
      [1, 1],
      [3, 2],
      [2, 1],
    ]);
    expect(result.metrics).toEqual({
      shiftsConsidered: 3,
      assigned: 2,
      openSlots: 4,
      flaggedAssignments: 0,
    });
  });
});
