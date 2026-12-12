import type { EventStatus, PrismaClient } from '@prisma/client';
import { badUserInput, notFound } from '../../lib/errors.js';
import { createEventsRepository, type EventFilterInput } from './events.repository.js';

export interface CreateEventServiceInput {
  coordinatorId: number;
  categoryId: number;
  title: string;
  description?: string | null;
  location: string;
  address: string;
  startDate: string;
  endDate: string;
  status?: EventStatus | null;
}

export interface UpdateEventServiceInput {
  coordinatorId?: number | null;
  categoryId?: number | null;
  title?: string | null;
  description?: string | null;
  location?: string | null;
  address?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: EventStatus | null;
}

function parseDateValue(value: string, fieldName: string): Date {
  const trimmed = value.trim();
  if (!trimmed) {
    throw badUserInput(`${fieldName} is required.`);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw badUserInput(`${fieldName} must be a valid date.`);
  }
  return parsed;
}

function ensureDateRange(startDate: Date, endDate: Date) {
  if (endDate.getTime() < startDate.getTime()) {
    throw badUserInput('endDate must be on or after startDate.');
  }
}

function serializeEvent<
  T extends {
    startDate: Date;
    endDate: Date;
    createdAt: Date;
    updatedAt: Date;
  },
>(event: T) {
  return {
    ...event,
    startDate: event.startDate.toISOString(),
    endDate: event.endDate.toISOString(),
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export function createEventsService(prisma: PrismaClient) {
  const repository = createEventsRepository(prisma);

  async function validateCoordinator(coordinatorId: number) {
    const user = await repository.findUserById(coordinatorId);
    if (!user) {
      throw notFound(`Coordinator with id ${coordinatorId} was not found.`);
    }
    if (user.role !== 'COORDINATOR') {
      throw badUserInput(`User with id ${coordinatorId} must have COORDINATOR role.`);
    }
  }

  async function validateCategory(categoryId: number) {
    const category = await repository.findCategoryById(categoryId);
    if (!category) {
      throw notFound(`Event category with id ${categoryId} was not found.`);
    }
  }

  return {
    async list(filter?: EventFilterInput) {
      const items = await repository.list(filter);
      return items.map(serializeEvent);
    },

    async getById(id: number) {
      const item = await repository.findById(id);
      return item ? serializeEvent(item) : null;
    },

    listCategories() {
      return repository.listCategories();
    },

    async create(input: CreateEventServiceInput) {
      const title = input.title.trim();
      const location = input.location.trim();
      const address = input.address.trim();

      if (!title) throw badUserInput('Event title cannot be empty.');
      if (!location) throw badUserInput('Event location cannot be empty.');
      if (!address) throw badUserInput('Event address cannot be empty.');

      const startDate = parseDateValue(input.startDate, 'startDate');
      const endDate = parseDateValue(input.endDate, 'endDate');
      ensureDateRange(startDate, endDate);

      await Promise.all([
        validateCoordinator(input.coordinatorId),
        validateCategory(input.categoryId),
      ]);

      const created = await repository.create({
        coordinatorId: input.coordinatorId,
        categoryId: input.categoryId,
        title,
        description: input.description ?? null,
        location,
        address,
        startDate,
        endDate,
        status: input.status ?? 'DRAFT',
      });

      return serializeEvent(created);
    },

    async update(id: number, input: UpdateEventServiceInput) {
      const existing = await repository.findById(id);
      if (!existing) {
        throw notFound(`Event with id ${id} was not found.`);
      }

      if (input.coordinatorId !== undefined && input.coordinatorId !== null) {
        await validateCoordinator(input.coordinatorId);
      }

      if (input.categoryId !== undefined && input.categoryId !== null) {
        await validateCategory(input.categoryId);
      }

      let nextTitle: string | undefined;
      if (input.title !== undefined && input.title !== null) {
        nextTitle = input.title.trim();
        if (!nextTitle) throw badUserInput('Event title cannot be empty.');
      }

      let nextLocation: string | undefined;
      if (input.location !== undefined && input.location !== null) {
        nextLocation = input.location.trim();
        if (!nextLocation) throw badUserInput('Event location cannot be empty.');
      }

      let nextAddress: string | undefined;
      if (input.address !== undefined && input.address !== null) {
        nextAddress = input.address.trim();
        if (!nextAddress) throw badUserInput('Event address cannot be empty.');
      }

      const nextStartDate =
        input.startDate !== undefined && input.startDate !== null
          ? parseDateValue(input.startDate, 'startDate')
          : existing.startDate;

      const nextEndDate =
        input.endDate !== undefined && input.endDate !== null
          ? parseDateValue(input.endDate, 'endDate')
          : existing.endDate;

      ensureDateRange(nextStartDate, nextEndDate);

      const updated = await repository.update(id, {
        ...(input.coordinatorId !== undefined && input.coordinatorId !== null
          ? { coordinatorId: input.coordinatorId }
          : {}),
        ...(input.categoryId !== undefined && input.categoryId !== null
          ? { categoryId: input.categoryId }
          : {}),
        ...(nextTitle !== undefined ? { title: nextTitle } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(nextLocation !== undefined ? { location: nextLocation } : {}),
        ...(nextAddress !== undefined ? { address: nextAddress } : {}),
        ...(input.startDate !== undefined && input.startDate !== null
          ? { startDate: nextStartDate }
          : {}),
        ...(input.endDate !== undefined && input.endDate !== null ? { endDate: nextEndDate } : {}),
        ...(input.status !== undefined && input.status !== null ? { status: input.status } : {}),
      });

      return serializeEvent(updated);
    },

    async delete(id: number) {
      const existing = await repository.findById(id);
      if (!existing) {
        throw notFound(`Event with id ${id} was not found.`);
      }
      await repository.delete(id);
      return true;
    },
  };
}
