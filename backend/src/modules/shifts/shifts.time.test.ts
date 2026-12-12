import { afterEach, describe, expect, it } from 'vitest';
import { createShiftSchema } from './shifts.validation.js';
import {
  fromDbDate,
  fromDbTime,
  overlaps,
  shiftEndInstant,
  shiftStartInstant,
  toDbDate,
  toDbTime,
} from './shifts.time.js';

const originalTimezone = process.env.TZ;

afterEach(() => {
  if (originalTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimezone;
});

function shift(date: string, start: string, end: string) {
  return { shiftDate: toDbDate(date), startTime: toDbTime(start), endTime: toDbTime(end) };
}

describe('shift time helpers', () => {
  it('round-trips UTC dates and times', () => {
    expect(fromDbDate(toDbDate('2026-12-12'))).toBe('2026-12-12');
    expect(fromDbTime(toDbTime('23:59'))).toBe('23:59');
  });

  it('handles UTC+7 offsets without changing the stored value', () => {
    process.env.TZ = 'Asia/Bangkok';
    expect(fromDbDate(toDbDate('2026-12-12'))).toBe('2026-12-12');
    expect(fromDbTime(toDbTime('00:00'))).toBe('00:00');
  });

  it('converts Vietnam wall-clock shift times using UTC arithmetic', () => {
    process.env.TZ = 'UTC';
    const laterToday = shift('2026-12-12', '08:30', '10:00');
    expect(shiftStartInstant(laterToday).toISOString()).toBe('2026-12-12T01:30:00.000Z');
    expect(shiftEndInstant(laterToday).toISOString()).toBe('2026-12-12T03:00:00.000Z');
    expect(shiftStartInstant(shift('2026-12-12', '00:00', '01:00')).toISOString()).toBe(
      '2026-12-11T17:00:00.000Z',
    );
  });

  it('does not depend on the host timezone', () => {
    process.env.TZ = 'Asia/Ho_Chi_Minh';
    expect(shiftStartInstant(shift('2026-12-12', '08:30', '10:00')).toISOString()).toBe(
      '2026-12-12T01:30:00.000Z',
    );
  });

  it('treats touching shift ends as non-overlapping and handles different days', () => {
    expect(
      overlaps(shift('2026-12-12', '08:00', '10:00'), shift('2026-12-12', '10:00', '11:00')),
    ).toBe(false);
    expect(
      overlaps(shift('2026-12-12', '08:00', '10:00'), shift('2026-12-13', '08:00', '10:00')),
    ).toBe(false);
  });

  it('detects partial, contained, and identical overlaps', () => {
    const base = shift('2026-12-12', '08:00', '12:00');
    expect(overlaps(base, shift('2026-12-12', '11:00', '13:00'))).toBe(true);
    expect(overlaps(base, shift('2026-12-12', '09:00', '10:00'))).toBe(true);
    expect(overlaps(base, shift('2026-12-12', '08:00', '12:00'))).toBe(true);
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
