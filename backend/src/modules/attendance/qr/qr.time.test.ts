import { describe, expect, it } from 'vitest';

import { toDbDate, toDbTime } from '../../shifts/shifts.time.js';

import { getQRTimeWindow, isQRWindowOpen, isQRExpired } from './qr.time.js';

const morningShift = {
  shiftDate: toDbDate('2026-12-20'),
  startTime: toDbTime('08:00'),
  endTime: toDbTime('11:00'),
};

describe('QR time helpers', () => {
  describe('getQRTimeWindow', () => {
    it('opens exactly 60 minutes before shift start', () => {
      const window = getQRTimeWindow(morningShift);

      expect(window.opensAt.toISOString()).toBe('2026-12-20T00:00:00.000Z');
    });

    it('expires exactly at shift start', () => {
      const window = getQRTimeWindow(morningShift);

      expect(window.expiresAt.toISOString()).toBe('2026-12-20T01:00:00.000Z');
    });

    it('handles shifts starting at midnight', () => {
      const midnightShift = {
        shiftDate: toDbDate('2026-12-20'),
        startTime: toDbTime('00:00'),
        endTime: toDbTime('02:00'),
      };

      const window = getQRTimeWindow(midnightShift);

      expect(window.opensAt.toISOString()).toBe('2026-12-19T16:00:00.000Z');

      expect(window.expiresAt.toISOString()).toBe('2026-12-19T17:00:00.000Z');
    });
  });

  describe('isQRWindowOpen', () => {
    const window = getQRTimeWindow(morningShift);

    it.each([
      ['2026-12-19T23:59:59.999Z', false],
      ['2026-12-20T00:00:00.000Z', true],
      ['2026-12-20T00:30:00.000Z', true],
      ['2026-12-20T00:59:59.999Z', true],
      ['2026-12-20T01:00:00.000Z', false],
      ['2026-12-20T01:00:00.001Z', false],
    ])('returns correct result at %s', (time, expected) => {
      expect(isQRWindowOpen(window, new Date(time))).toBe(expected);
    });
  });

  describe('isQRExpired', () => {
    const window = getQRTimeWindow(morningShift);

    it.each([
      ['2026-12-20T00:59:59.999Z', false],
      ['2026-12-20T01:00:00.000Z', true],
      ['2026-12-20T01:00:00.001Z', true],
    ])('returns correct expiration at %s', (time, expected) => {
      expect(isQRExpired(window, new Date(time))).toBe(expected);
    });
  });
});
