import type { PrismaClient } from '@prisma/client';
import { badUserInput, notFound } from '../../lib/errors.js';
import { QR_ERROR_MESSAGES } from '../attendance/qr/qr.constants.js';
import { validateQRProtectedShiftUpdate } from './shifts.qr-protection.js';

export interface CreateShiftData {
  eventId: number;
  shiftName: string;
  shiftDate: Date;
  startTime: Date;
  endTime: Date;
  quota: number;
  description: string | null;
  expRequired: boolean;
  skillIds?: number[];
}

export interface UpdateShiftData {
  shiftName?: string;
  shiftDate?: Date;
  startTime?: Date;
  endTime?: Date;
  quota?: number;
  description?: string | null;
  expRequired?: boolean;
  skillIds?: number[];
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
    async create(data: CreateShiftData) {
      const { skillIds, ...shiftData } = data;
      const uniqueSkillIds = Array.from(new Set(skillIds ?? []));

      if (uniqueSkillIds.length > 0) {
        const existingSkillsCount = await prisma.skill.count({
          where: { id: { in: uniqueSkillIds } },
        });
        if (existingSkillsCount !== uniqueSkillIds.length) {
          throw badUserInput('One or more selected skills do not exist.');
        }
      }

      return prisma.shift.create({
        data: {
          ...shiftData,
          ...(uniqueSkillIds.length > 0
            ? {
                shiftSkills: {
                  create: uniqueSkillIds.map((skillId) => ({ skillId })),
                },
              }
            : {}),
        },
        include: { event: true },
      });
    },
    update(id: number, data: UpdateShiftData) {
      return prisma.$transaction(async (tx) => {
        await tx.$queryRaw`
          SELECT "shift_id"
          FROM "shifts"
          WHERE "shift_id" = ${id}
          FOR UPDATE
        `;

        const existing = await tx.shift.findUnique({
          where: { id },
          select: {
            shiftDate: true,
            startTime: true,
            endTime: true,
            qrToken: true,
            qrExpiresAt: true,
          },
        });

        if (!existing) {
          throw notFound(QR_ERROR_MESSAGES.SHIFT_NOT_FOUND);
        }

        const { skillIds, ...shiftData } = data;
        validateQRProtectedShiftUpdate(existing, shiftData);

        if (shiftData.quota !== undefined) {
          const activeSignups = await tx.schedule.count({
            where: { shiftId: id, isAssigned: true },
          });

          if (shiftData.quota < activeSignups) {
            throw badUserInput(`Quota cannot be lower than the ${activeSignups} active sign-ups.`);
          }
        }

        const uniqueSkillIds = skillIds !== undefined ? Array.from(new Set(skillIds)) : undefined;

        if (uniqueSkillIds && uniqueSkillIds.length > 0) {
          const existingSkillsCount = await tx.skill.count({
            where: { id: { in: uniqueSkillIds } },
          });
          if (existingSkillsCount !== uniqueSkillIds.length) {
            throw badUserInput('One or more selected skills do not exist.');
          }
        }

        return tx.shift.update({
          where: { id },
          data: {
            ...shiftData,
            ...(uniqueSkillIds !== undefined
              ? {
                  shiftSkills: {
                    deleteMany: {},
                    create: uniqueSkillIds.map((skillId) => ({ skillId })),
                  },
                }
              : {}),
          },
          include: { event: true },
        });
      });
    },
    delete(id: number) {
      return prisma.shift.delete({ where: { id } });
    },
    countActiveSignups(shiftId: number) {
      return prisma.schedule.count({
        where: { shiftId, isAssigned: true },
      });
    },
    countSchedules(shiftId: number) {
      return prisma.schedule.count({ where: { shiftId } });
    },
    countActiveSignupsByShiftIds(ids: number[]) {
      if (ids.length === 0) return Promise.resolve([]);
      return prisma.schedule.groupBy({
        by: ['shiftId'],
        where: { shiftId: { in: ids }, isAssigned: true },
        _count: { _all: true },
      });
    },
  };
}
