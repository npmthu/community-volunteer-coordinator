import type { PrismaClient, UserRole } from '@prisma/client';
import { EventStatus } from '@prisma/client';
import { ZodError } from 'zod';
import { badUserInput, conflict, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import {
  createShiftsRepository,
  type CreateShiftData,
  type UpdateShiftData,
} from './shifts.repository.js';
import {
  fromDbDate,
  fromDbTime,
  overlaps,
  shiftStartInstant,
  toDbDate,
  toDbTime,
} from './shifts.time.js';
import { validateShiftRange } from './shifts.validation.js';

export interface AvailableShiftsFilter {
  eventId?: number | null;
  search?: string | null;
  onlyAvailable?: boolean | null;
}

export interface ShiftServiceContext {
  currentUser: { userId: number; role: UserRole } | null;
  now?: () => Date;
}

export interface CreateShiftInput {
  eventId: number;
  shiftName: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  description?: string | null;
  expRequired?: boolean;
  skillIds?: number[];
}

export interface UpdateShiftInput {
  shiftName?: string;
  shiftDate?: string;
  startTime?: string;
  endTime?: string;
  quota?: number;
  description?: string | null;
  expRequired?: boolean;
  skillIds?: number[];
}

export function createShiftsService(
  prisma: PrismaClient,
  repository = createShiftsRepository(prisma),
) {
  async function requireCoordinatorOwner(eventId: number, ctx: ShiftServiceContext) {
    if (!ctx.currentUser) throw unauthenticated();
    if (ctx.currentUser.role !== 'COORDINATOR') throw forbidden('Coordinator role required.');

    const event = await repository.findEventById(eventId);
    if (!event) throw notFound('Event not found.');
    if (event.coordinatorId !== ctx.currentUser.userId)
      throw forbidden('You do not own this event.');
    return event;
  }

  async function requireShiftOwner(shiftId: number, ctx: ShiftServiceContext) {
    const shift = await repository.findById(shiftId);
    if (!shift) throw notFound('Shift not found.');
    await requireCoordinatorOwner(shift.eventId, ctx);
    return shift;
  }

  function requireAuthenticatedVolunteer(ctx: ShiftServiceContext) {
    if (!ctx.currentUser) throw unauthenticated();
    if (ctx.currentUser.role !== 'VOLUNTEER') {
      throw forbidden('Volunteer role required.');
    }
    return ctx.currentUser;
  }

  function validateCreateRange(input: CreateShiftInput) {
    try {
      return validateShiftRange({
        shiftName: input.shiftName,
        shiftDate: input.shiftDate,
        startTime: input.startTime,
        endTime: input.endTime,
        quota: input.quota,
        description: input.description ?? null,
        expRequired: input.expRequired ?? false,
      });
    } catch (error) {
      if (error instanceof ZodError)
        throw badUserInput(error.issues[0]?.message ?? 'Invalid shift input.');
      throw error;
    }
  }

  return {
    async createShift(input: CreateShiftInput, ctx: ShiftServiceContext) {
      const event = await requireCoordinatorOwner(input.eventId, ctx);
      if (event.status === EventStatus.COMPLETED || event.status === EventStatus.CANCELLED) {
        throw conflict('Cannot create shifts for a completed or cancelled event.');
      }

      const range = validateCreateRange(input);
      const shiftDate = toDbDate(range.shiftDate);
      if (shiftDate < event.startDate || shiftDate > event.endDate) {
        throw badUserInput('Shift date must fall within the event date range.');
      }

      const data: CreateShiftData = {
        eventId: input.eventId,
        shiftName: range.shiftName,
        shiftDate,
        startTime: toDbTime(range.startTime),
        endTime: toDbTime(range.endTime),
        quota: range.quota,
        description: range.description ?? null,
        expRequired: range.expRequired ?? false,
        ...(input.skillIds !== undefined ? { skillIds: input.skillIds } : {}),
      };
      return repository.create(data);
    },

    async updateShift(id: number, input: UpdateShiftInput, ctx: ShiftServiceContext) {
      const existing = await requireShiftOwner(id, ctx);
      const merged = {
        shiftName: input.shiftName ?? existing.shiftName,
        shiftDate: input.shiftDate ?? fromDbDate(existing.shiftDate),
        startTime: input.startTime ?? fromDbTime(existing.startTime),
        endTime: input.endTime ?? fromDbTime(existing.endTime),
        quota: input.quota ?? existing.quota,
        description: input.description !== undefined ? input.description : existing.description,
        expRequired: input.expRequired ?? existing.expRequired,
      };
      let range;
      try {
        range = validateShiftRange(merged);
      } catch (error) {
        if (error instanceof ZodError)
          throw badUserInput(error.issues[0]?.message ?? 'Invalid shift input.');
        throw error;
      }

      const event = await repository.findEventById(existing.eventId);
      if (!event) throw notFound('Event not found.');
      const shiftDate = toDbDate(range.shiftDate);
      if (shiftDate < event.startDate || shiftDate > event.endDate) {
        throw badUserInput('Shift date must fall within the event date range.');
      }

      const data: UpdateShiftData = {
        shiftName: range.shiftName,
        shiftDate,
        startTime: toDbTime(range.startTime),
        endTime: toDbTime(range.endTime),
        quota: range.quota,
        description: range.description ?? null,
        expRequired: range.expRequired ?? false,
        ...(input.skillIds !== undefined ? { skillIds: input.skillIds } : {}),
      };
      return repository.update(id, data);
    },

    async deleteShift(id: number, ctx: ShiftServiceContext) {
      await requireShiftOwner(id, ctx);
      const scheduleCount = await repository.countSchedules(id);
      if (scheduleCount > 0) {
        throw conflict('Shift has sign-ups and cannot be deleted.');
      }
      await repository.delete(id);
      return true;
    },

    async getShift(id: number, ctx: ShiftServiceContext) {
      const shift = await repository.findById(id);
      if (!shift) return null;
      if (shift.event.status === EventStatus.DRAFT) {
        if (
          !ctx.currentUser ||
          ctx.currentUser.role !== 'COORDINATOR' ||
          shift.event.coordinatorId !== ctx.currentUser.userId
        ) {
          return null;
        }
      }
      return shift;
    },

    async listShifts(eventId: number, ctx: ShiftServiceContext) {
      const event = await repository.findEventById(eventId);
      if (!event) throw notFound('Event not found.');
      if (event.status === EventStatus.DRAFT) {
        if (
          !ctx.currentUser ||
          ctx.currentUser.role !== 'COORDINATOR' ||
          event.coordinatorId !== ctx.currentUser.userId
        ) {
          throw notFound('Event not found.');
        }
      }
      return repository.findByEventId(eventId);
    },

    async listAvailableShiftsForVolunteer(
      filter: AvailableShiftsFilter | undefined,
      ctx: ShiftServiceContext,
    ) {
      const user = requireAuthenticatedVolunteer(ctx);
      const currentTime = (ctx.now ?? (() => new Date()))();
      const trimmedSearch = filter?.search?.trim();

      const [shifts, activeSchedules, volunteerSkills] = await Promise.all([
        prisma.shift.findMany({
          where: {
            ...(filter?.eventId ? { eventId: filter.eventId } : {}),
            ...(trimmedSearch
              ? { shiftName: { contains: trimmedSearch, mode: 'insensitive' } }
              : {}),
            event: {
              status: { in: [EventStatus.UPCOMING, EventStatus.IN_PROGRESS] },
            },
          },
          include: {
            event: { select: { id: true, title: true, status: true } },
            schedules: {
              where: { isAssigned: true },
              select: { volunteerId: true },
            },
            shiftSkills: {
              select: { skillId: true },
            },
          },
          orderBy: [{ shiftDate: 'asc' }, { startTime: 'asc' }],
        }),
        prisma.schedule.findMany({
          where: { volunteerId: user.userId, isAssigned: true },
          include: {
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
        }),
        prisma.volunteerSkill.findMany({
          where: { volunteerId: user.userId },
          select: { skillId: true },
        }),
      ]);

      const volunteerSkillSet = new Set(volunteerSkills.map((item) => item.skillId));
      const activeShiftTimes = activeSchedules.map((entry) => entry.shift);

      return shifts
        .filter((shift) => shiftStartInstant(shift) > currentTime)
        .map((shift) => {
          const signedUpCount = shift.schedules.length;
          const slotsLeft = Math.max(shift.quota - signedUpCount, 0);
          const viewerSignedUp = shift.schedules.some((entry) => entry.volunteerId === user.userId);

          const conflictingShifts = activeShiftTimes
            .filter((other) => other.id !== shift.id && overlaps(other, shift))
            .map((other) => ({
              shiftId: other.id,
              shiftName: other.shiftName,
              startTime: fromDbTime(other.startTime),
              endTime: fromDbTime(other.endTime),
            }));

          const hasTimeConflict = conflictingShifts.length > 0;
          const meetsSkillRequirement =
            shift.shiftSkills.length === 0 ||
            shift.shiftSkills.some((item) => volunteerSkillSet.has(item.skillId));
          const canApply =
            !viewerSignedUp && slotsLeft > 0 && !hasTimeConflict && meetsSkillRequirement;

          return {
            ...shift,
            signedUpCount,
            slotsLeft,
            viewerSignedUp,
            hasTimeConflict,
            canApply,
            conflictingShifts,
          };
        })
        .filter((shift) => (filter?.onlyAvailable ? shift.canApply : true));
    },
  };
}
