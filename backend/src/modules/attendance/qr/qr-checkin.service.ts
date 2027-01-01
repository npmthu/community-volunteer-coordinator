import { Prisma, UserRole, UserStatus, type PrismaClient } from '@prisma/client';

import { conflict, forbidden, notFound } from '../../../lib/errors.js';

import { formatAttendance } from '../attendance.mapper.js';

import { QR_ERROR_MESSAGES } from './qr.constants.js';

import { createQRRepository } from './qr.repository.js';

import { getQRTimeWindow } from './qr.time.js';

import {
  requireQRVolunteer,
  validateQRToken,
  validateQREventStatus,
  validateQRTimeWindow,
  validateStoredQR,
  type QRServiceContext,
} from './qr.validation.js';

export function createQRCheckInService(
  prisma: PrismaClient,
  repository = createQRRepository(prisma),
  clock: () => Date = () => new Date(),
) {
  return {
    async checkIn(token: string, ctx: QRServiceContext) {
      const volunteer = requireQRVolunteer(ctx);

      validateQRToken(token);

      try {
        return await repository.withTransaction(async (tx) => {
          await repository.lockUser(tx, volunteer.userId);

          const user = await repository.findVolunteer(tx, volunteer.userId);

          if (!user || user.role !== UserRole.VOLUNTEER) {
            throw forbidden(QR_ERROR_MESSAGES.VOLUNTEER_REQUIRED);
          }

          if (user.status !== UserStatus.ACTIVE) {
            throw forbidden(QR_ERROR_MESSAGES.ACTIVE_VOLUNTEER_REQUIRED);
          }

          const initialShift = await repository.findShiftByToken(tx, token);

          if (!initialShift) {
            throw notFound(QR_ERROR_MESSAGES.QR_TOKEN_NOT_FOUND);
          }

          await repository.lockEvent(tx, initialShift.eventId);
          await repository.lockShift(tx, initialShift.id);

          const shift = await repository.findShift(tx, initialShift.id);

          if (!shift || shift.qrToken !== token) {
            throw notFound(QR_ERROR_MESSAGES.QR_TOKEN_NOT_FOUND);
          }

          if (shift.eventId !== initialShift.eventId) {
            throw conflict(QR_ERROR_MESSAGES.INVALID_QR_STATE);
          }

          validateQREventStatus(shift);

          const window = getQRTimeWindow(shift);

          validateStoredQR(shift, window);
          validateQRTimeWindow(window, clock());

          const schedule = await repository.findSchedule(tx, volunteer.userId, shift.id);

          if (!schedule?.isAssigned) {
            throw forbidden(QR_ERROR_MESSAGES.SCHEDULE_REQUIRED);
          }

          const existingAttendance = await repository.findAttendance(
            tx,
            volunteer.userId,
            shift.id,
          );

          if (existingAttendance) {
            throw conflict(QR_ERROR_MESSAGES.ALREADY_CHECKED_IN);
          }

          const checkinTime = clock();

          validateQRTimeWindow(window, checkinTime);

          const attendance = await repository
            .createAttendance(tx, volunteer.userId, shift.id, checkinTime)
            .catch((error: unknown) => {
              if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
                throw conflict(QR_ERROR_MESSAGES.ALREADY_CHECKED_IN);
              }

              throw error;
            });

          return formatAttendance(attendance);
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
          throw conflict(QR_ERROR_MESSAGES.CHECK_IN_CONFLICT);
        }

        throw error;
      }
    },
  };
}

export type QRCheckInService = ReturnType<typeof createQRCheckInService>;
