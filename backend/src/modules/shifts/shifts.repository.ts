import type { Prisma, PrismaClient } from '@prisma/client';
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

async function requireKnownSkills(tx: Prisma.TransactionClient, skillIds: number[]) {
  if (!skillIds.length) return;
  const count = await tx.skill.count({ where: { id: { in: skillIds } } });
  if (count !== skillIds.length) throw badUserInput('One or more required skills do not exist.');
}

export function createShiftsRepository(prisma: PrismaClient) {
  return {
    findOpenShifts(eventId?: number | null, trimmedSearch?: string) {
      return prisma.shift.findMany({
        where: {
          ...(eventId ? { eventId: eventId } : {}),
          ...(trimmedSearch ? { shiftName: { contains: trimmedSearch, mode: 'insensitive' } } : {}),
          event: {
            status: { in: ['UPCOMING', 'IN_PROGRESS'] },
          },
        },
        include: {
          event: { select: { id: true, title: true, status: true } },
          shiftSkills: { select: { skillId: true } },
          schedules: {
            where: { isAssigned: true },
            select: { volunteerId: true },
          },
        },
        orderBy: [{ shiftDate: 'asc' }, { startTime: 'asc' }],
      });
    },
    findVolunteerAvailability(id: number) {
      return prisma.user.findUnique({
        where: { id },
        select: {
          status: true,
          volunteerSkills: { select: { skillId: true } },
          schedules: {
            where: { OR: [{ isAssigned: true }, { waitlistedAt: { not: null } }] },
            select: {
              isAssigned: true,
              waitlistedAt: true,
              shift: {
                select: {
                  id: true,
                  shiftName: true,
                  shiftDate: true,
                  startTime: true,
                  endTime: true,
                },
              },
            },
          },
        },
      });
    },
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
    create({ skillIds = [], ...data }: CreateShiftData) {
      return prisma.$transaction(async (tx) => {
        await requireKnownSkills(tx, skillIds);
        return tx.shift.create({
          data: {
            ...data,
            shiftSkills: { create: skillIds.map((skillId) => ({ skillId })) },
          },
          include: { event: true },
        });
      });
    },
    update(id: number, { skillIds, ...data }: UpdateShiftData) {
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

        validateQRProtectedShiftUpdate(existing, data);

        if (data.quota !== undefined) {
          const activeSignups = await tx.schedule.count({
            where: { shiftId: id, isAssigned: true },
          });

          if (data.quota < activeSignups) {
            throw badUserInput(`Quota cannot be lower than the ${activeSignups} active sign-ups.`);
          }
        }

        if (skillIds !== undefined) {
          await requireKnownSkills(tx, skillIds);
          await tx.shiftSkillRequired.deleteMany({ where: { shiftId: id } });
          if (skillIds.length) {
            await tx.shiftSkillRequired.createMany({
              data: skillIds.map((skillId) => ({ shiftId: id, skillId })),
            });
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
