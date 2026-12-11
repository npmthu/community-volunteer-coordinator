import type { PrismaClient, UserRole } from '@prisma/client';
import { EventStatus, ShiftStatus } from '@prisma/client';
import { ZodError } from 'zod';
import { badUserInput, conflict, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import {
  createShiftsRepository,
  type CreateShiftData,
  type UpdateShiftData,
} from './shifts.repository.js';
import { fromDbDate, fromDbTime, toDbDate, toDbTime } from './shifts.time.js';
import { validateShiftRange } from './shifts.validation.js';

export interface ShiftServiceContext {
  currentUser: { id: string; role: UserRole } | null;
}

export interface CreateShiftInput {
  eventId: string;
  name: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  quota: number;
  description?: string | null;
  expRequired?: boolean;
  skillIds?: string[];
}

export interface UpdateShiftInput {
  name?: string;
  shiftDate?: string;
  startTime?: string;
  endTime?: string;
  quota?: number;
  description?: string | null;
  expRequired?: boolean;
  status?: 'OPEN' | 'CLOSED' | 'CANCELLED';
  skillIds?: string[];
}

export function createShiftsService(
  prisma: PrismaClient,
  repository = createShiftsRepository(prisma),
) {
  async function requireCoordinatorOwner(eventId: string, ctx: ShiftServiceContext) {
    if (!ctx.currentUser) throw unauthenticated();
    if (ctx.currentUser.role !== 'COORDINATOR') throw forbidden('Coordinator role required.');

    const event = await repository.findEventById(eventId);
    if (!event) throw notFound('Event not found.');
    if (event.coordinatorId !== ctx.currentUser.id) throw forbidden('You do not own this event.');
    return event;
  }

  async function requireShiftOwner(shiftId: string, ctx: ShiftServiceContext) {
    const shift = await repository.findById(shiftId);
    if (!shift) throw notFound('Shift not found.');
    await requireCoordinatorOwner(shift.eventId, ctx);
    return shift;
  }

  function validateCreateRange(input: CreateShiftInput) {
    try {
      return validateShiftRange({
        name: input.name,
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
        name: range.name,
        shiftDate,
        startTime: toDbTime(range.startTime),
        endTime: toDbTime(range.endTime),
        quota: range.quota,
        description: range.description ?? null,
        expRequired: range.expRequired ?? false,
        status: ShiftStatus.OPEN,
      };
      return repository.create(data);
    },

    async updateShift(id: string, input: UpdateShiftInput, ctx: ShiftServiceContext) {
      const existing = await requireShiftOwner(id, ctx);
      if (existing.status === ShiftStatus.CANCELLED) {
        throw conflict('A cancelled shift cannot be edited.');
      }

      const merged = {
        name: input.name ?? existing.name,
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
        name: range.name,
        shiftDate,
        startTime: toDbTime(range.startTime),
        endTime: toDbTime(range.endTime),
        quota: range.quota,
        description: range.description ?? null,
        expRequired: range.expRequired ?? false,
      };
      if (input.status !== undefined) data.status = input.status;

      return repository.update(id, data);
    },

    async deleteShift(id: string, ctx: ShiftServiceContext) {
      await requireShiftOwner(id, ctx);
      const scheduleCount = await repository.countSchedules(id);
      if (scheduleCount > 0) {
        throw conflict('Shift has sign-ups. Set it to CANCELLED instead.');
      }
      await repository.delete(id);
      return true;
    },

    async getShift(id: string, ctx: ShiftServiceContext) {
      const shift = await repository.findById(id);
      if (!shift) return null;
      if (shift.event.status === EventStatus.DRAFT) {
        if (
          !ctx.currentUser ||
          ctx.currentUser.role !== 'COORDINATOR' ||
          shift.event.coordinatorId !== ctx.currentUser.id
        ) {
          return null;
        }
      }
      return shift;
    },

    async listShifts(eventId: string, ctx: ShiftServiceContext) {
      const event = await repository.findEventById(eventId);
      if (!event) throw notFound('Event not found.');
      if (event.status === EventStatus.DRAFT) {
        if (
          !ctx.currentUser ||
          ctx.currentUser.role !== 'COORDINATOR' ||
          event.coordinatorId !== ctx.currentUser.id
        ) {
          throw notFound('Event not found.');
        }
      }
      return repository.findByEventId(eventId);
    },
  };
}
