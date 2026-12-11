import { describe, expect, it } from 'vitest';
import { createShiftSchema } from './shifts.validation.js';
import { fromDbDate, fromDbTime, toDbDate, toDbTime } from './shifts.time.js';

describe('shift time helpers', () => {
  it('round-trips UTC dates and times', () => {
    expect(fromDbDate(toDbDate('2026-12-12'))).toBe('2026-12-12');
    expect(fromDbTime(toDbTime('23:59'))).toBe('23:59');
  });

  it('handles UTC+7 offsets without changing the stored value', () => {
    const originalOffset = process.env.TZ;
    process.env.TZ = 'Asia/Bangkok';
    expect(fromDbDate(toDbDate('2026-12-12'))).toBe('2026-12-12');
    expect(fromDbTime(toDbTime('00:00'))).toBe('00:00');
    if (originalOffset === undefined) delete process.env.TZ;
    else process.env.TZ = originalOffset;
  });
});

describe('shift validation', () => {
  it('rejects impossible dates', () => {
    const result = createShiftSchema.safeParse({
      shiftName: 'Morning',
      shiftDate: '2026-02-30',
      startTime: '08:00',
      endTime: '10:00',
      quota: 2,
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid time and reversed range', () => {
    expect(
      createShiftSchema.safeParse({
        shiftName: 'Morning',
        shiftDate: '2026-12-12',
        startTime: '25:00',
        endTime: '10:00',
        quota: 2,
      }).success,
    ).toBe(false);
    expect(
      createShiftSchema.safeParse({
        shiftName: 'Morning',
        shiftDate: '2026-12-12',
        startTime: '10:00',
        endTime: '10:00',
        quota: 2,
      }).success,
    ).toBe(false);
  });

  it('rejects empty names and non-positive quotas', () => {
    expect(
      createShiftSchema.safeParse({
        shiftName: ' ',
        shiftDate: '2026-12-12',
        startTime: '08:00',
        endTime: '10:00',
        quota: 0,
      }).success,
    ).toBe(false);
  });
});
