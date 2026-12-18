import type { Prisma, PrismaClient } from '@prisma/client';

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

    withTransaction<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
      return prisma.$transaction(operation);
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
