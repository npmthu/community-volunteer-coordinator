import { describe, expect, it } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import { planSchedules } from './planSchedules.js';
import type { PlanShift, PlanVolunteer, WaitlistCandidate } from './planning.types.js';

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

    expect(result.metrics).toMatchObject({
      shiftsConsidered: 1,
      assigned: 1,
      openSlots: 1,
      flaggedAssignments: 1,
    });
    expect(result.shifts[0].warnings).toEqual([
      {
        volunteerId: 7,
        volunteerName: 'An',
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
      [3, 2],
      [1, 1],
      [2, 1],
    ]);
    expect(result.metrics).toMatchObject({
      shiftsConsidered: 3,
      assigned: 2,
      openSlots: 4,
      flaggedAssignments: 0,
    });
  });
});

const candidate = (id: number, changes: Partial<WaitlistCandidate> = {}): WaitlistCandidate => ({
  ...volunteer,
  id,
  fullName: String(id),
  assignments: [],
  shiftId: 1,
  waitlistedAt: new Date('2027-01-01T00:00Z'),
  ...changes,
});

describe('collective gaps and waitlist priority', () => {
  it('counts only active volunteers, even when inactive assignments occupy all slots', () => {
    const result = planSchedules(
      [{ ...shift, quota: 1 }],
      [{ ...volunteer, active: false }],
      [candidate(8)],
    );
    const row = result.shifts[0];
    expect(row.activeAssigned).toBe(0);
    expect(row.suggestions).toEqual([]);
    expect(row.issues.map((issue) => issue.type)).toEqual([
      'SHORT_STAFF',
      'SKILL_GAP',
      'NO_EXPERIENCE',
    ]);
    expect(row.issues.every((issue) => issue.unresolvedReason === 'SHIFT_FULL')).toBe(true);
    expect(result.metrics).toMatchObject({ openIssues: 3, suggestions: 0 });
  });

  it('combines skills and experience across volunteers without individual warnings', () => {
    const other = { ...volunteer, id: 8, skillIds: [5] };
    const team = [{ ...volunteer, attendedCount: 0 }, other];
    const row = planSchedules(
      [{ ...shift, requiredSkills: [...shift.requiredSkills, { id: 5, name: 'Water' }] }],
      team,
    ).shifts[0];
    expect(row.issues).toEqual([]);
    expect(row.warnings).toEqual([]);
  });

  it('recalculates fixes after each suggestion and uses time then ID to break ties', () => {
    const earlier = new Date('2026-12-31T22:00Z');
    const pool = [
      candidate(4),
      candidate(3),
      candidate(2, { skillIds: [], waitlistedAt: earlier }),
      candidate(1, { skillIds: [], attendedCount: 0, waitlistedAt: earlier }),
    ];
    const row = planSchedules([shift], [], pool).shifts[0];
    expect(row.suggestions).toEqual([
      {
        volunteerId: 3,
        volunteerName: '3',
        waitlistedAt: '2027-01-01T00:00:00.000Z',
        fixes: ['Fills one slot', 'Covers First Aid', 'Adds experience'],
      },
      {
        volunteerId: 1,
        volunteerName: '1',
        waitlistedAt: earlier.toISOString(),
        fixes: ['Fills one slot'],
      },
    ]);
    expect(
      row.issues.every((issue) => issue.resolvedBySuggestions && issue.unresolvedReason === null),
    ).toBe(true);
  });

  it('explains missing qualifications, conflicts, inactive candidates and empty queues', () => {
    const plan = (people: WaitlistCandidate[]) => planSchedules([shift], [], people).shifts[0];
    const unqualified = candidate(1, { skillIds: [], attendedCount: 0 });
    expect(plan([unqualified]).issues.map((issue) => issue.unresolvedReason)).toEqual([
      'ALREADY_SUGGESTED',
      'NO_SKILLED_CANDIDATE',
      'NO_EXPERIENCED_CANDIDATE',
    ]);
    expect(plan([candidate(1, { active: false })]).issues[0].unresolvedReason).toBe(
      'NO_CANDIDATES',
    );
    const busy = candidate(2, { assignments: [{ ...shift, id: 9 }] });
    expect(plan([busy]).issues[0].unresolvedReason).toBe('TIME_OVERLAP');
    expect(
      plan([
        candidate(2, {
          assignments: [{ ...shift, id: 9, startTime: shift.endTime, endTime: toDbTime('12:00') }],
        }),
      ]).suggestions,
    ).toHaveLength(1);
  });

  it('prioritizes empty shifts, time, number of issues, then ID and never reuses a person', () => {
    const shifts = [
      shift,
      { ...shift, id: 2, expRequired: false },
      { ...shift, id: 4 },
      { ...shift, id: 3 },
      { ...shift, id: 5, startTime: toDbTime('08:00'), expRequired: false },
    ];
    const pool = shifts.map((s) => candidate(8, { shiftId: s.id }));
    const result = planSchedules(shifts, [volunteer], pool);
    expect(result.shifts.map((s) => s.shiftId)).toEqual([5, 3, 4, 2, 1]);
    expect(result.metrics.suggestions).toBe(1);
    expect(result.shifts[1].issues[0].unresolvedReason).toBe('ALREADY_SUGGESTED');
  });
});
