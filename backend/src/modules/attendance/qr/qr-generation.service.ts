import { randomBytes } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';

import { conflict, notFound } from '../../../lib/errors.js';

import { QR_ERROR_MESSAGES, QR_TOKEN_BYTES, QR_TOKEN_ENCODING } from './qr.constants.js';

import { createQRRepository } from './qr.repository.js';
import { getQRTimeWindow } from './qr.time.js';

import {
  requireQRCoordinator,
  validateQRShiftId,
  validateQROwnership,
  validateQREventStatus,
  validateQRTimeWindow,
  validateStoredQR,
  type QRServiceContext,
} from './qr.validation.js';

export interface QRSession {
  shiftId: number;
  token: string;
  opensAt: Date;
  expiresAt: Date;
  serverTime: Date;
}

export function createQRGenerationService(
  prisma: PrismaClient,
  repository = createQRRepository(prisma),
  clock: () => Date = () => new Date(),
) {
  return {
    async generateQR(shiftId: number, ctx: QRServiceContext): Promise<QRSession> {
      const coordinator = requireQRCoordinator(ctx);

      validateQRShiftId(shiftId);

      return repository.withTransaction(async (tx) => {
        const initialShift = await repository.findShift(tx, shiftId);

        if (!initialShift) {
          throw notFound(QR_ERROR_MESSAGES.SHIFT_NOT_FOUND);
        }

        validateQROwnership(initialShift, coordinator.userId);

        await repository.lockEvent(tx, initialShift.eventId);
        await repository.lockShift(tx, shiftId);

        const shift = await repository.findShift(tx, shiftId);

        if (!shift) {
          throw notFound(QR_ERROR_MESSAGES.SHIFT_NOT_FOUND);
        }

        if (shift.eventId !== initialShift.eventId) {
          throw conflict(QR_ERROR_MESSAGES.INVALID_QR_STATE);
        }

        validateQROwnership(shift, coordinator.userId);
        validateQREventStatus(shift);

        const window = getQRTimeWindow(shift);
        const now = clock();

        validateQRTimeWindow(window, now);
        validateStoredQR(shift, window);

        let token = shift.qrToken;

        if (token === null) {
          token = randomBytes(QR_TOKEN_BYTES).toString(QR_TOKEN_ENCODING);

          const result = await repository.saveQR(tx, shiftId, token, window.expiresAt);

          if (result.count !== 1) {
            throw conflict(QR_ERROR_MESSAGES.QR_SAVE_FAILED);
          }
        }

        const serverTime = clock();

        validateQRTimeWindow(window, serverTime);

        return {
          shiftId,
          token,
          opensAt: window.opensAt,
          expiresAt: window.expiresAt,
          serverTime,
        };
      });
    },
  };
}

export type QRGenerationService = ReturnType<typeof createQRGenerationService>;
