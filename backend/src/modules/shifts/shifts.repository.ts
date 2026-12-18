import { ScheduleStatus, type PrismaClient } from '@prisma/client';
import { badUserInput } from '../../lib/errors.js';

export interface CreateShiftData {
  eventId: number;
  shiftName: string;
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
  quota: number;
  description: string | null;
  expRequired: boolean;
}

export interface UpdateShiftData {
  shiftName?: string;
  shiftDate?: Date;
  startTime?: Date;
  endTime?: Date;
  quota?: number;
  description?: string | null;
  expRequired?: boolean;
}

export function createShiftsRepository(prisma: PrismaClient) {
  return {
    findById(id: number) {
      return prisma.shift.findUnique({
        where: { id },
        include: { event: true },
      });
    },
    findByEventId(eventId: number) {
      return prisma.shift.findMany({
        where: { eventId },
        include: { event: true },
        orderBy: [{ shiftDate: 'asc' }, { startTime: 'asc' }],
      });
    },
    findEventById(eventId: number) {
      return prisma.event.findUnique({ where: { id: eventId } });
    },
    create(data: CreateShiftData) {
      return prisma.shift.create({ data, include: { event: true } });
    },
    update(id: number, data: UpdateShiftData) {
      return prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "shift_id" FROM "shifts" WHERE "shift_id" = ${id} FOR UPDATE`;
        if (data.quota !== undefined) {
          const activeSignups = await tx.schedule.count({
            where: { shiftId: id, status: ScheduleStatus.CONFIRMED },
          });
          if (data.quota < activeSignups) {
            throw badUserInput(`Quota cannot be lower than the ${activeSignups} active sign-ups.`);
          }
        }
        return tx.shift.update({
          where: { id },
          data,
          include: { event: true },
        });
      });
    },
    delete(id: number) {
      return prisma.shift.delete({ where: { id } });
    },
    countActiveSignups(shiftId: number) {
      return prisma.schedule.count({
        where: { shiftId, status: ScheduleStatus.CONFIRMED },
      });
    },
    countSchedules(shiftId: number) {
      return prisma.schedule.count({ where: { shiftId } });
    },
    countActiveSignupsByShiftIds(ids: number[]) {
      if (ids.length === 0) return Promise.resolve([]);
      return prisma.schedule.groupBy({
        by: ['shiftId'],
        where: { shiftId: { in: ids }, status: ScheduleStatus.CONFIRMED },
        _count: { _all: true },
      });
    },
  };
}
