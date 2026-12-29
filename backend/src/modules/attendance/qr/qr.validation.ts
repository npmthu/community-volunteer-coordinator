import { UserRole } from '@prisma/client';

import { badUserInput, conflict, forbidden, unauthenticated } from '../../../lib/errors.js';

import { QR_ALLOWED_EVENT_STATUSES, QR_ERROR_MESSAGES, QR_TOKEN_LENGTH } from './qr.constants.js';

import type { QRShiftRecord } from './qr.repository.js';

import { isQRExpired, isQRWindowOpen, type QRTimeWindow } from './qr.time.js';

export interface QRServiceContext {
  currentUser: {
    userId: number;
    role: UserRole;
  } | null;
}

export function requireQRCoordinator(ctx: QRServiceContext) {
  const user = ctx.currentUser;

  if (!user) {
    throw unauthenticated();
  }

  if (user.role !== UserRole.COORDINATOR) {
    throw forbidden(QR_ERROR_MESSAGES.COORDINATOR_REQUIRED);
  }

  return user;
}

export function requireQRVolunteer(ctx: QRServiceContext) {
  const user = ctx.currentUser;

  if (!user) {
    throw unauthenticated();
  }

  if (user.role !== UserRole.VOLUNTEER) {
    throw forbidden(QR_ERROR_MESSAGES.VOLUNTEER_REQUIRED);
  }

  return user;
}

export function validateQRToken(token: string): void {
  if (typeof token !== 'string' || token.length !== QR_TOKEN_LENGTH || /[^0-9a-f]/.test(token)) {
    throw badUserInput(QR_ERROR_MESSAGES.INVALID_QR_TOKEN);
  }
}

export function validateQRShiftId(shiftId: number): void {
  if (!Number.isSafeInteger(shiftId) || shiftId <= 0) {
    throw badUserInput(QR_ERROR_MESSAGES.INVALID_SHIFT_ID);
  }
}

export function validateQROwnership(shift: QRShiftRecord, coordinatorId: number): void {
  if (shift.event.coordinatorId !== coordinatorId) {
    throw forbidden(QR_ERROR_MESSAGES.EVENT_NOT_OWNED);
  }
}

export function validateQREventStatus(shift: QRShiftRecord): void {
  if (!QR_ALLOWED_EVENT_STATUSES.has(shift.event.status)) {
    throw conflict(QR_ERROR_MESSAGES.EVENT_UNAVAILABLE);
  }
}

export function validateQRTimeWindow(window: QRTimeWindow, now: Date): void {
  if (isQRExpired(window, now)) {
    throw conflict(QR_ERROR_MESSAGES.QR_EXPIRED);
  }

  if (!isQRWindowOpen(window, now)) {
    throw conflict(QR_ERROR_MESSAGES.WINDOW_NOT_OPEN);
  }
}

export function validateStoredQR(shift: QRShiftRecord, window: QRTimeWindow): void {
  const { qrToken, qrExpiresAt } = shift;

  if (qrToken === null && qrExpiresAt === null) {
    return;
  }

  if (qrToken === null || qrToken.trim().length === 0 || qrExpiresAt === null) {
    throw conflict(QR_ERROR_MESSAGES.INVALID_QR_STATE);
  }

  if (qrExpiresAt.getTime() !== window.expiresAt.getTime()) {
    throw conflict(QR_ERROR_MESSAGES.INVALID_QR_STATE);
  }
}
