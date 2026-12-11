import type { PrismaClient } from '@prisma/client';
import { badUserInput } from '../../lib/errors.js';

export interface CreateShiftData {
  eventId: string;
  name: string;
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
  quota: number;
  description: string | null;
  expRequired: boolean;
  status: 'OPEN';
}

export interface UpdateShiftData {
  name?: string;
  shiftDate?: Date;
  startTime?: Date;
  endTime?: Date;
  quota?: number;
  description?: string | null;
  expRequired?: boolean;
  status?: 'OPEN' | 'CLOSED' | 'CANCELLED';
}

export function createShiftsRepository(prisma: PrismaClient) {
  return {
    findById(id: string) {
      return prisma.shift.findUnique({
        where: { id },
        include: { event: true },
      });
    },
    findByEventId(eventId: string) {
      return prisma.shift.findMany({
        where: { eventId },
        include: { event: true },
        orderBy: [{ shiftDate: 'asc' }, { startTime: 'asc' }],
      });
    },
    findEventById(eventId: string) {
      return prisma.event.findUnique({ where: { id: eventId } });
    },
    create(data: CreateShiftData) {
      return prisma.shift.create({ data, include: { event: true } });
    },
    update(id: string, data: UpdateShiftData) {
      return prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "shifts" WHERE "id" = ${id} FOR UPDATE`;
        if (data.quota !== undefined) {
          const activeSignups = await tx.schedule.count({
            where: { shiftId: id, isAssigned: true },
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
    delete(id: string) {
      return prisma.shift.delete({ where: { id } });
    },
    countActiveSignups(shiftId: string) {
      return prisma.schedule.count({
        where: { shiftId, isAssigned: true },
      });
    },
    countSchedules(shiftId: string) {
      return prisma.schedule.count({ where: { shiftId } });
    },
    countActiveSignupsByShiftIds(ids: string[]) {
      if (ids.length === 0) return Promise.resolve([]);
      return prisma.schedule.groupBy({
        by: ['shiftId'],
        where: { shiftId: { in: ids }, isAssigned: true },
        _count: { _all: true },
      });
    },
  };
}
