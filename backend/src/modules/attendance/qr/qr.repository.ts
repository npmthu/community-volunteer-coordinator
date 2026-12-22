import { AttendanceStatus, type Prisma, type PrismaClient } from '@prisma/client';

import { attendanceInclude } from '../attendance.mapper.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

const qrShiftSelect = {
  id: true,
  eventId: true,
  shiftName: true,
  shiftDate: true,
  startTime: true,
  endTime: true,
  qrToken: true,
  qrExpiresAt: true,
  event: {
    select: {
      id: true,
      coordinatorId: true,
      title: true,
      status: true,
      location: true,
      address: true,
    },
  },
} satisfies Prisma.ShiftSelect;

export type QRShiftRecord = Prisma.ShiftGetPayload<{
  select: typeof qrShiftSelect;
}>;

export function createQRRepository(prisma: PrismaClient) {
  return {
    findShift(client: DbClient, shiftId: number) {
      return client.shift.findUnique({
        where: { id: shiftId },
        select: qrShiftSelect,
      });
    },

    findShiftByToken(client: DbClient, token: string) {
      return client.shift.findUnique({
        where: { qrToken: token },
        select: qrShiftSelect,
      });
    },

    withTransaction<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
      return prisma.$transaction(operation);
    },

    lockUser(tx: Prisma.TransactionClient, userId: number) {
      return tx.$queryRaw`
        SELECT "user_id"
        FROM "users"
        WHERE "user_id" = ${userId}
        FOR UPDATE
      `;
    },

    lockEvent(tx: Prisma.TransactionClient, eventId: number) {
      return tx.$queryRaw`
        SELECT "event_id"
        FROM "events"
        WHERE "event_id" = ${eventId}
        FOR UPDATE
      `;
    },

    lockShift(tx: Prisma.TransactionClient, shiftId: number) {
      return tx.$queryRaw`
        SELECT "shift_id"
        FROM "shifts"
        WHERE "shift_id" = ${shiftId}
        FOR UPDATE
      `;
    },

    findVolunteer(tx: Prisma.TransactionClient, volunteerId: number) {
      return tx.user.findUnique({
        where: { id: volunteerId },
        select: {
          id: true,
          role: true,
          status: true,
        },
      });
    },

    findSchedule(tx: Prisma.TransactionClient, volunteerId: number, shiftId: number) {
      return tx.schedule.findUnique({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
        select: {
          isAssigned: true,
        },
      });
    },

    findAttendance(tx: Prisma.TransactionClient, volunteerId: number, shiftId: number) {
      return tx.attendance.findUnique({
        where: {
          volunteerId_shiftId: { volunteerId, shiftId },
        },
        select: {
          volunteerId: true,
        },
      });
    },

    createAttendance(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      shiftId: number,
      checkinTime: Date,
    ) {
      return tx.attendance.create({
        data: {
          volunteerId,
          shiftId,
          status: AttendanceStatus.PRESENT,
          checkinTime,
        },
        include: attendanceInclude,
      });
    },

    saveQR(tx: Prisma.TransactionClient, shiftId: number, qrToken: string, qrExpiresAt: Date) {
      return tx.shift.updateMany({
        where: {
          id: shiftId,
          qrToken: null,
          qrExpiresAt: null,
        },
        data: {
          qrToken,
          qrExpiresAt,
        },
      });
    },
  };
}

export type QRRepository = ReturnType<typeof createQRRepository>;
