import type { PrismaClient } from '@prisma/client';

import { notFound } from '../../../lib/errors.js';

import {
  QR_ALLOWED_EVENT_STATUSES,
  QR_ERROR_MESSAGES,
  QR_STATUS,
  type QRStatus,
} from './qr.constants.js';

import { createQRRepository, type QRShiftRecord } from './qr.repository.js';

import { getQRTimeWindow, isQRExpired, isQRWindowOpen, type QRTimeWindow } from './qr.time.js';

import {
  requireQRCoordinator,
  validateQRShiftId,
  validateQROwnership,
  validateStoredQR,
  type QRServiceContext,
} from './qr.validation.js';

export interface QRState {
  shiftId: number;
  status: QRStatus;
  opensAt: Date;
  expiresAt: Date;
  serverTime: Date;
}

function resolveQRStatus(shift: QRShiftRecord, window: QRTimeWindow, now: Date): QRStatus {
  if (!QR_ALLOWED_EVENT_STATUSES.has(shift.event.status)) {
    return QR_STATUS.UNAVAILABLE;
  }

  validateStoredQR(shift, window);

  if (isQRExpired(window, now)) {
    return QR_STATUS.EXPIRED;
  }

  if (!isQRWindowOpen(window, now)) {
    return QR_STATUS.NOT_AVAILABLE;
  }

  return shift.qrToken === null ? QR_STATUS.AVAILABLE : QR_STATUS.ACTIVE;
}

export function createQRStatusService(
  prisma: PrismaClient,
  repository = createQRRepository(prisma),
  clock: () => Date = () => new Date(),
) {
  return {
    async getQRStatus(shiftId: number, ctx: QRServiceContext): Promise<QRState> {
      const coordinator = requireQRCoordinator(ctx);

      validateQRShiftId(shiftId);

      const shift = await repository.findShift(prisma, shiftId);

      if (!shift) {
        throw notFound(QR_ERROR_MESSAGES.SHIFT_NOT_FOUND);
      }

      validateQROwnership(shift, coordinator.userId);

      const window = getQRTimeWindow(shift);
      const serverTime = clock();

      return {
        shiftId,
        status: resolveQRStatus(shift, window, serverTime),
        opensAt: window.opensAt,
        expiresAt: window.expiresAt,
        serverTime,
      };
    },
  };
}

export type QRStatusService = ReturnType<typeof createQRStatusService>;
