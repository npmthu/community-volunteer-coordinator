import type { Prisma, PrismaClient } from '@prisma/client';

type DbClient = PrismaClient | Prisma.TransactionClient;

const scheduleInclude = {
  shift: { include: { event: true } },
  attendance: { select: { status: true } },
} satisfies Prisma.ScheduleInclude;

export function createSchedulesRepository(prisma: PrismaClient) {
  return {
    findUserStatus(userId: number) {
      return prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
    },

    findUserStatusInTransaction(tx: Prisma.TransactionClient, userId: number) {
      return tx.user.findUnique({ where: { id: userId }, select: { status: true } });
    },

    findShift(shiftId: number) {
      return prisma.shift.findUnique({ where: { id: shiftId }, include: { event: true } });
    },

    findShiftInTransaction(tx: Prisma.TransactionClient, shiftId: number) {
      return tx.shift.findUnique({
        where: { id: shiftId },
        include: {
          event: true,
          shiftSkills: { select: { skillId: true } },
        },
      });
    },

    findVolunteerSkillIdsInTransaction(tx: Prisma.TransactionClient, volunteerId: number) {
      return tx.volunteerSkill
        .findMany({
          where: { volunteerId },
          select: { skillId: true },
        })
        .then((rows) => rows.map((row) => row.skillId));
    },

    lockUser(tx: Prisma.TransactionClient, userId: number) {
      return tx.$queryRaw`SELECT "user_id" FROM "users" WHERE "user_id" = ${userId} FOR UPDATE`;
    },

    lockShift(tx: Prisma.TransactionClient, shiftId: number) {
      return tx.$queryRaw`SELECT "shift_id" FROM "shifts" WHERE "shift_id" = ${shiftId} FOR UPDATE`;
    },

    findSchedule(client: DbClient, volunteerId: number, shiftId: number) {
      return client.schedule.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        include: scheduleInclude,
      });
    },

    countActive(tx: Prisma.TransactionClient, shiftId: number) {
      return tx.schedule.count({ where: { shiftId, isAssigned: true } });
    },

    findActiveForVolunteerOnDate(tx: Prisma.TransactionClient, volunteerId: number, date: Date) {
      return tx.schedule.findMany({
        where: { volunteerId, isAssigned: true, shift: { shiftDate: date } },
        include: { shift: true },
      });
    },

    activateOrCreate(tx: Prisma.TransactionClient, volunteerId: number, shiftId: number) {
      return tx.schedule.upsert({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        update: { isAssigned: true, notes: null },
        create: { volunteerId, shiftId, isAssigned: true },
        include: scheduleInclude,
      });
    },

    deactivate(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      shiftId: number,
      note: string | null,
    ) {
      return tx.schedule.update({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        data: { isAssigned: false, notes: note },
        include: scheduleInclude,
      });
    },

    async hasAttendanceInTransaction(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      shiftId: number,
    ) {
      const attendance = await tx.attendance.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        select: { volunteerId: true },
      });
      return attendance !== null;
    },

    listByVolunteer(volunteerId: number) {
      return prisma.schedule.findMany({
        where: { volunteerId, isAssigned: true },
        include: scheduleInclude,
      });
    },
  };
}
