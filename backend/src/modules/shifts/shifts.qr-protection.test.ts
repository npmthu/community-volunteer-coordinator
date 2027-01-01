import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GraphQLError } from 'graphql';

import { QR_ERROR_MESSAGES } from '../attendance/qr/qr.constants.js';

import {
  validateQRProtectedShiftUpdate,
  type QRProtectedShift,
  type ShiftStartUpdate,
} from './shifts.qr-protection.js';

import { shiftStartInstant, toDbDate, toDbTime } from './shifts.time.js';

const TEST_DATE = {
  ORIGINAL: '2026-12-20',
  UPDATED: '2026-12-21',
} as const;

const TEST_TIME = {
  START: '08:00',
  END: '11:00',
  EARLIER: '07:00',
  LATER: '09:00',
} as const;

const TEST_TOKEN = 'test-qr-protection-token';

const TEST_CLOCK = {
  ACTIVE: new Date('2026-12-20T00:30:00.000Z'),
  EXPIRED: new Date('2026-12-20T01:30:00.000Z'),
} as const;

function createShiftWithoutQR(): QRProtectedShift {
  return {
    shiftDate: toDbDate(TEST_DATE.ORIGINAL),
    startTime: toDbTime(TEST_TIME.START),
    endTime: toDbTime(TEST_TIME.END),
    qrToken: null,
    qrExpiresAt: null,
  };
}

function createShiftWithQR(): QRProtectedShift {
  const shift = createShiftWithoutQR();

  return {
    ...shift,
    qrToken: TEST_TOKEN,
    qrExpiresAt: shiftStartInstant(shift),
  };
}

function expectQRConflict(shift: QRProtectedShift, update: ShiftStartUpdate): void {
  let caughtError: unknown;

  try {
    validateQRProtectedShiftUpdate(shift, update);
  } catch (error) {
    caughtError = error;
  }

  expect(caughtError).toBeInstanceOf(GraphQLError);

  const error = caughtError as GraphQLError;

  expect(error.message).toBe(QR_ERROR_MESSAGES.SHIFT_START_LOCKED);

  expect(error.extensions.code).toBe('CONFLICT');
}

describe('validateQRProtectedShiftUpdate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(TEST_CLOCK.ACTIVE);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('shift without QR', () => {
    it('QR-PROTECT-01: allows changing start time', () => {
      const shift = createShiftWithoutQR();

      expect(() =>
        validateQRProtectedShiftUpdate(shift, {
          startTime: toDbTime(TEST_TIME.LATER),
        }),
      ).not.toThrow();
    });

    it('QR-PROTECT-02: allows changing shift date', () => {
      const shift = createShiftWithoutQR();

      expect(() =>
        validateQRProtectedShiftUpdate(shift, {
          shiftDate: toDbDate(TEST_DATE.UPDATED),
        }),
      ).not.toThrow();
    });

    it('QR-PROTECT-03: allows changing date and time', () => {
      const shift = createShiftWithoutQR();

      expect(() =>
        validateQRProtectedShiftUpdate(shift, {
          shiftDate: toDbDate(TEST_DATE.UPDATED),
          startTime: toDbTime(TEST_TIME.LATER),
        }),
      ).not.toThrow();
    });
  });

  describe('shift with active QR', () => {
    it('QR-PROTECT-04: rejects a later start time', () => {
      expectQRConflict(createShiftWithQR(), {
        startTime: toDbTime(TEST_TIME.LATER),
      });
    });

    it('QR-PROTECT-05: rejects an earlier start time', () => {
      expectQRConflict(createShiftWithQR(), {
        startTime: toDbTime(TEST_TIME.EARLIER),
      });
    });

    it('QR-PROTECT-06: rejects changing shift date', () => {
      expectQRConflict(createShiftWithQR(), {
        shiftDate: toDbDate(TEST_DATE.UPDATED),
      });
    });

    it('QR-PROTECT-07: rejects changing date and time', () => {
      expectQRConflict(createShiftWithQR(), {
        shiftDate: toDbDate(TEST_DATE.UPDATED),
        startTime: toDbTime(TEST_TIME.LATER),
      });
    });

    it('QR-PROTECT-08: allows the same start time', () => {
      expect(() =>
        validateQRProtectedShiftUpdate(createShiftWithQR(), {
          startTime: toDbTime(TEST_TIME.START),
        }),
      ).not.toThrow();
    });

    it('QR-PROTECT-09: allows the same shift date', () => {
      expect(() =>
        validateQRProtectedShiftUpdate(createShiftWithQR(), {
          shiftDate: toDbDate(TEST_DATE.ORIGINAL),
        }),
      ).not.toThrow();
    });

    it('QR-PROTECT-10: allows the same date and time', () => {
      expect(() =>
        validateQRProtectedShiftUpdate(createShiftWithQR(), {
          shiftDate: toDbDate(TEST_DATE.ORIGINAL),
          startTime: toDbTime(TEST_TIME.START),
        }),
      ).not.toThrow();
    });

    it('QR-PROTECT-11: allows updates without start fields', () => {
      expect(() => validateQRProtectedShiftUpdate(createShiftWithQR(), {})).not.toThrow();
    });
  });

  describe('shift with expired QR', () => {
    beforeEach(() => {
      vi.setSystemTime(TEST_CLOCK.EXPIRED);
    });

    it('QR-PROTECT-12: rejects changing expired QR start time', () => {
      const shift = createShiftWithQR();

      expect(shift.qrExpiresAt!.getTime()).toBeLessThan(Date.now());

      expectQRConflict(shift, {
        startTime: toDbTime(TEST_TIME.LATER),
      });
    });

    it('QR-PROTECT-13: rejects changing expired QR shift date', () => {
      const shift = createShiftWithQR();

      expect(shift.qrExpiresAt!.getTime()).toBeLessThan(Date.now());

      expectQRConflict(shift, {
        shiftDate: toDbDate(TEST_DATE.UPDATED),
      });
    });
  });

  describe('inconsistent QR state', () => {
    it('QR-PROTECT-14: protects a shift with token only', () => {
      const shift = {
        ...createShiftWithQR(),
        qrExpiresAt: null,
      };

      expectQRConflict(shift, {
        startTime: toDbTime(TEST_TIME.LATER),
      });
    });

    it('QR-PROTECT-15: protects a shift with expiration only', () => {
      const shift = {
        ...createShiftWithQR(),
        qrToken: null,
      };

      expectQRConflict(shift, {
        shiftDate: toDbDate(TEST_DATE.UPDATED),
      });
    });
  });

  describe('input immutability', () => {
    it('QR-PROTECT-16: does not mutate input data', () => {
      const shift = createShiftWithQR();

      const update: ShiftStartUpdate = {
        shiftDate: toDbDate(TEST_DATE.ORIGINAL),
        startTime: toDbTime(TEST_TIME.START),
      };

      const originalShift = structuredClone(shift);
      const originalUpdate = structuredClone(update);

      validateQRProtectedShiftUpdate(shift, update);

      expect(shift).toEqual(originalShift);
      expect(update).toEqual(originalUpdate);

      const rejectedUpdate: ShiftStartUpdate = {
        startTime: toDbTime(TEST_TIME.LATER),
      };

      const originalRejectedUpdate = structuredClone(rejectedUpdate);

      expectQRConflict(shift, rejectedUpdate);

      expect(shift).toEqual(originalShift);
      expect(rejectedUpdate).toEqual(originalRejectedUpdate);
    });
  });
});
