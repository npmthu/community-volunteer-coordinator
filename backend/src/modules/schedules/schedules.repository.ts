import type { Prisma, PrismaClient } from '@prisma/client';
import { overlaps, type DbShiftTime } from '../shifts/shifts.time.js';

type DbClient = PrismaClient | Prisma.TransactionClient;

const scheduleInclude = {
  shift: { include: { event: true } },
  attendance: { select: { status: true } },
} satisfies Prisma.ScheduleInclude;

export const scheduleReadInclude = {
  volunteer: {
    select: { id: true, email: true, fullName: true, role: true, isEmailVerified: true },
  },
  shift: {
    select: {
      id: true,
      eventId: true,
      shiftName: true,
      shiftDate: true,
      startTime: true,
      endTime: true,
      quota: true,
      event: { select: { id: true, title: true, status: true } },
    },
  },
  attendance: { select: { status: true } },
} satisfies Prisma.ScheduleInclude;

export function createSchedulesRepository(prisma: PrismaClient) {
  return {
    findUserStatus(userId: number) {
      return prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
    },

    findUserStatusInTransaction(tx: Prisma.TransactionClient, userId: number) {
      return tx.user.findUnique({ where: { id: userId }, select: { status: true, role: true } });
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

    async lockUser(tx: Prisma.TransactionClient, userId: number): Promise<void> {
      await tx.$queryRaw`SELECT "user_id" FROM "users" WHERE "user_id" = ${userId} FOR UPDATE`;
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

    createSchedule(
      tx: Prisma.TransactionClient,
      data: { volunteerId: number; shiftId: number; isAssigned: boolean; notes: string | null },
    ) {
      return tx.schedule.create({ data, include: scheduleReadInclude });
    },

    updateSchedule(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      shiftId: number,
      data: { isAssigned?: boolean; notes?: string | null },
    ) {
      return tx.schedule.update({
        where: { volunteerId_shiftId: { volunteerId, shiftId } },
        data,
        include: scheduleReadInclude,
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
        update: { isAssigned: true, waitlistedAt: null, notes: null },
        create: { volunteerId, shiftId, isAssigned: true, waitlistedAt: null },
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
        data: { isAssigned: false, waitlistedAt: null, notes: note },
        include: scheduleInclude,
      });
    },

    // The caller holds the volunteer lock for the entire assignment transaction.
    async clearOverlappingWaitlists(
      tx: Prisma.TransactionClient,
      volunteerId: number,
      assigned: DbShiftTime & { id: number },
    ) {
      const waiting = { volunteerId, isAssigned: false, waitlistedAt: { not: null } };
      const rows = await tx.schedule.findMany({
        where: {
          ...waiting,
          shiftId: { not: assigned.id },
          shift: { shiftDate: assigned.shiftDate },
        },
        select: {
          shiftId: true,
          shift: { select: { shiftDate: true, startTime: true, endTime: true } },
        },
      });
      const ids = rows
        .filter(({ shift }) => overlaps(shift, assigned))
        .map(({ shiftId }) => shiftId);
      if (ids.length === 0) return;
      await tx.schedule.updateMany({
        where: { ...waiting, shiftId: { in: ids } },
        data: { waitlistedAt: null },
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
