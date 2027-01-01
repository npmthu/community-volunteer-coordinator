import type { Prisma, PrismaClient } from '@prisma/client';
import { createSchedulesRepository } from './schedules.repository.js';

type Tx = Prisma.TransactionClient;
const shiftTime = { shiftDate: true, startTime: true, endTime: true } as const;
const include = { shift: { include: { event: true } } } satisfies Prisma.ScheduleInclude;
const waitlisted = { isAssigned: false, waitlistedAt: { not: null } };

export function createWaitlistRepository(prisma: PrismaClient) {
  return {
    ...createSchedulesRepository(prisma),

    findEvent(tx: Tx, eventId: number) {
      return tx.event.findUnique({ where: { id: eventId }, select: { status: true } });
    },

    // Acquire all shift locks in a stable order after locking the volunteer.
    async lockEventShifts(tx: Tx, eventId: number) {
      const rows = await tx.$queryRaw<{ shift_id: number }[]>`
        SELECT "shift_id" FROM "shifts"
        WHERE "event_id" = ${eventId}
        ORDER BY "shift_id" FOR UPDATE
      `;
      return rows.map((row) => row.shift_id);
    },

    findEventCandidates(tx: Tx, volunteerId: number, shiftIds: number[]) {
      return tx.shift.findMany({
        where: {
          id: { in: shiftIds },
          schedules: {
            none: { volunteerId, OR: [{ isAssigned: true }, { waitlistedAt: { not: null } }] },
          },
        },
        select: { id: true, ...shiftTime },
      });
    },

    findAssignedOnDates(tx: Tx, volunteerId: number, dates: Date[]) {
      return tx.schedule.findMany({
        where: { volunteerId, isAssigned: true, shift: { shiftDate: { in: dates } } },
        select: { shift: { select: shiftTime } },
      });
    },

    async joinWaitlists(tx: Tx, volunteerId: number, shiftIds: number[], waitlistedAt: Date) {
      // Revive only inactive rows. Duplicate keys leave assignments and queue times intact.
      const revived = await tx.schedule.updateManyAndReturn({
        where: { volunteerId, shiftId: { in: shiftIds }, isAssigned: false, waitlistedAt: null },
        data: { waitlistedAt, notes: null },
        include,
      });
      const added = await tx.schedule.createManyAndReturn({
        data: shiftIds.map((shiftId) => ({
          volunteerId,
          shiftId,
          isAssigned: false,
          waitlistedAt,
        })),
        skipDuplicates: true,
        include,
      });
      return [...revived, ...added].sort((a, b) => a.shiftId - b.shiftId);
    },

    leaveWaitlists(tx: Tx, volunteerId: number, shiftIds: number[]) {
      return tx.schedule.updateManyAndReturn({
        where: { volunteerId, shiftId: { in: shiftIds }, ...waitlisted },
        data: { waitlistedAt: null },
        include,
      });
    },

    async promote(tx: Tx, volunteerId: number, shiftId: number) {
      const [row] = await tx.schedule.updateManyAndReturn({
        where: { volunteerId, shiftId, ...waitlisted },
        data: { isAssigned: true, waitlistedAt: null, notes: null },
        include,
      });
      return row;
    },
  };
}
