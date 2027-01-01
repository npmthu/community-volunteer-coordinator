import { conflict } from '../../lib/errors.js';

import { QR_ERROR_MESSAGES } from '../attendance/qr/qr.constants.js';

import { shiftStartInstant, type DbShiftTime } from './shifts.time.js';

export interface QRProtectedShift extends DbShiftTime {
  qrToken: string | null;
  qrExpiresAt: Date | null;
}

export type ShiftStartUpdate = Partial<Pick<DbShiftTime, 'shiftDate' | 'startTime'>>;

export function validateQRProtectedShiftUpdate(
  existing: QRProtectedShift,
  update: ShiftStartUpdate,
): void {
  const hasQRState = existing.qrToken !== null || existing.qrExpiresAt !== null;

  if (!hasQRState) {
    return;
  }

  const nextShift: DbShiftTime = {
    shiftDate: update.shiftDate ?? existing.shiftDate,
    startTime: update.startTime ?? existing.startTime,
    endTime: existing.endTime,
  };

  const currentStart = shiftStartInstant(existing);
  const nextStart = shiftStartInstant(nextShift);

  if (currentStart.getTime() !== nextStart.getTime()) {
    throw conflict(QR_ERROR_MESSAGES.SHIFT_START_LOCKED);
  }
}
