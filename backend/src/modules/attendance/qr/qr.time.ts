import { shiftStartInstant, type DbShiftTime } from '../../shifts/shifts.time.js';

import { QR_VALIDITY_DURATION_MS } from './qr.constants.js';

export interface QRTimeWindow {
  opensAt: Date;
  expiresAt: Date;
}

export function getQRTimeWindow(shift: DbShiftTime): QRTimeWindow {
  const expiresAt = shiftStartInstant(shift);

  const opensAt = new Date(expiresAt.getTime() - QR_VALIDITY_DURATION_MS);

  return {
    opensAt,
    expiresAt,
  };
}

export function isQRWindowOpen(window: QRTimeWindow, now: Date): boolean {
  return now >= window.opensAt && now < window.expiresAt;
}

export function isQRExpired(window: QRTimeWindow, now: Date): boolean {
  return now >= window.expiresAt;
}
