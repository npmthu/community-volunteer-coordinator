import { ScheduleStatus, type Prisma, type PrismaClient } from '@prisma/client';
import { ACTIVE_SCHEDULE_STATUSES } from './schedules.constants.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

const scheduleInclude = {
  shift: { include: { event: true } },
  attendance: { select: { status: true } },
} satisfies Prisma.ScheduleInclude;

export function createSchedulesRepository(prisma: PrismaClient) {
  async function lockUsers(tx: Prisma.TransactionClient, userIds: number[]) {
    for (const userId of [...userIds].sort((a, b) => a - b)) {
      await tx.$queryRaw`SELECT "user_id" FROM "users" WHERE "user_id" = ${userId} FOR UPDATE`;
    }
  }

  async function lockShifts(tx: Prisma.TransactionClient, shiftIds: number[]) {
    for (const shiftId of [...shiftIds].sort((a, b) => a - b)) {
      await tx.$queryRaw`SELECT "shift_id" FROM "shifts" WHERE "shift_id" = ${shiftId} FOR UPDATE`;
    }
  }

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
      return tx.shift.findUnique({ where: { id: shiftId }, include: { event: true } });
    },

    lockUsers,

    lockShifts,

    lockUser(tx: Prisma.TransactionClient, userId: number) {
      return lockUsers(tx, [userId]);
    },

    lockShift(tx: Prisma.TransactionClient, shiftId: number) {
      return lockShifts(tx, [shiftId]);
    },

    findSchedule(client: DbClient, volunteerId: number, shiftId: number) {
      return client.schedule.findUnique({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        include: scheduleInclude,
      });
    },

    countActive(tx: Prisma.TransactionClient, shiftId: number) {
      return tx.schedule.count({
        where: { shiftId, status: ScheduleStatus.CONFIRMED },
      });
    },

    findActiveForVolunteerOnDate(tx: Prisma.TransactionClient, volunteerId: number, date: Date) {
      return tx.schedule.findMany({
        where: {
          volunteerId,
          status: ScheduleStatus.CONFIRMED,
          shift: { shiftDate: date },
        },
        include: { shift: true },
      });
    },

    countActiveForVolunteerInEvent(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      eventId: number,
    ) {
      return tx.schedule.count({
        where: {
          volunteerId,
          status: { in: [...ACTIVE_SCHEDULE_STATUSES] },
          shift: { eventId },
        },
      });
    },

    activateOrCreate(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      shiftId: number,
      status: ScheduleStatus = ScheduleStatus.CONFIRMED,
    ) {
      const appliedAt = new Date();
      return tx.schedule.upsert({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        update: { status, appliedAt, notes: null },
        create: { volunteerId, shiftId, status, appliedAt },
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
        data: { status: ScheduleStatus.CANCELLED, notes: note },
        include: scheduleInclude,
      });
    },

    setStatus(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      shiftId: number,
      status: ScheduleStatus,
    ) {
      return tx.schedule.update({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        data: { status, appliedAt: new Date() },
        include: scheduleInclude,
      });
    },

    setPlanningStatus(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      shiftId: number,
      status: ScheduleStatus,
    ) {
      return tx.schedule.update({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        data: { status },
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
        where: { volunteerId, status: { in: [...ACTIVE_SCHEDULE_STATUSES] } },
        include: scheduleInclude,
      });
    },

    findRequiredSkillIds(shiftId: number) {
      return prisma.shiftSkillRequired.findMany({
        where: { shiftId },
        select: { skillId: true },
      });
    },

    async findVolunteerSkillIds(volunteerId: number) {
      const records = await prisma.volunteerSkill.findMany({
        where: { volunteerId },
        select: { skillId: true },
      });
      return records.map((record) => record.skillId);
    },

    countPresentAttendances(volunteerId: number) {
      return prisma.attendance.count({ where: { volunteerId, status: 'PRESENT' } });
    },

    async loadEligibility(client: DbClient, volunteerId: number, shiftId: number) {
      const [required, skills, attendedCount] = await Promise.all([
        client.shiftSkillRequired.findMany({
          where: { shiftId },
          select: { skillId: true },
        }),
        client.volunteerSkill.findMany({
          where: { volunteerId },
          select: { skillId: true },
        }),
        client.attendance.count({ where: { volunteerId, status: 'PRESENT' } }),
      ]);
      return {
        requiredSkillIds: required.map((row) => row.skillId),
        skillIds: skills.map((row) => row.skillId),
        attendedCount,
      };
    },
  };
}
