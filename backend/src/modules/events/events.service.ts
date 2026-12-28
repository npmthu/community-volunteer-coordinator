import type { EventStatus, PrismaClient } from '@prisma/client';
import type { EventStatus as GraphQLEventStatus } from '../../generated/resolver-types.js';
import { badUserInput, forbidden, notFound } from '../../lib/errors.js';
import { parseInput } from '../../lib/validation.js';
import { createEventsRepository, type EventFilterInput } from './events.repository.js';
import { eventSearchSchema } from './events.validation.js';

export interface EventActor {
  userId: number;
  role: string;
}

export interface EventSearchInput {
  filter?: {
    search?: string | null;
    status?: 'DRAFT' | 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | null;
    categoryId?: number | null;
    location?: string | null;
    startDateFrom?: string | null;
    startDateTo?: string | null;
    endDateFrom?: string | null;
    endDateTo?: string | null;
  } | null;
  page?: { page?: number | null; limit?: number | null } | null;
  sort?: {
    field?: 'TITLE' | 'START_DATE' | 'CREATED_AT' | null;
    direction?: 'ASC' | 'DESC' | null;
  } | null;
}

export interface CreateEventServiceInput {
  coordinatorId?: number | null;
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
    status: EventStatus;
    startDate: Date;
    endDate: Date;
    createdAt: Date;
    updatedAt: Date;
    shifts?: ShiftWindow[];
  },
>(
  event: T,
): Omit<T, 'status' | 'startDate' | 'endDate' | 'createdAt' | 'updatedAt'> & {
  status: GraphQLEventStatus;
  startDate: string;
  endDate: string;
  createdAt: string;
  updatedAt: string;
} {
  const resolvedStatus = resolveStatusFromShifts({
    current: event.status,
    shifts: event.shifts ?? [],
    fallbackStart: event.startDate,
    fallbackEnd: event.endDate,
  });

  return {
    ...event,
    status: resolvedStatus as unknown as GraphQLEventStatus,
    startDate: event.startDate.toISOString(),
    endDate: event.endDate.toISOString(),
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

type ShiftWindow = { startTime: Date; endTime: Date };

function resolveStatusFromShifts(params: {
  current: EventStatus;
  shifts: ShiftWindow[];
  fallbackStart: Date;
  fallbackEnd: Date;
  now?: Date;
}): EventStatus {
  if (params.current === 'DRAFT' || params.current === 'CANCELLED') {
    return params.current;
  }

  const now = params.now ?? new Date();
  let start = params.fallbackStart;
  let end = params.fallbackEnd;

  if (params.shifts.length > 0) {
    start = new Date(Math.min(...params.shifts.map((s) => s.startTime.getTime())));
    end = new Date(Math.max(...params.shifts.map((s) => s.endTime.getTime())));
  }

  if (now < start) return 'UPCOMING';
  if (now <= end) return 'IN_PROGRESS';
  return 'COMPLETED';
}

const MANUAL_TRANSITIONS: Record<EventStatus, ReadonlySet<EventStatus>> = {
  DRAFT: new Set(['UPCOMING', 'CANCELLED']),
  UPCOMING: new Set(['IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  IN_PROGRESS: new Set(['COMPLETED', 'CANCELLED']),
  COMPLETED: new Set([]),
  CANCELLED: new Set([]),
};

function assertEventStatusTransition(params: {
  from: EventStatus;
  to: EventStatus;
  actor: EventActor;
  isOwner: boolean;
  startDate: Date;
  endDate: Date;
}) {
  if (params.from === params.to) return;
  if (params.actor.role !== 'COORDINATOR' || !params.isOwner) {
    throw forbidden('Only the event owner coordinator can change event status.');
  }
  if (!MANUAL_TRANSITIONS[params.from].has(params.to)) {
    throw badUserInput(`Invalid event status transition: ${params.from} -> ${params.to}.`);
  }
  if (params.to === 'UPCOMING' && !(params.startDate <= params.endDate)) {
    throw badUserInput('Event startDate must be on or before endDate to publish.');
  }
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

  function ensureOwner(existingCoordinatorId: number, actor: EventActor, action: string) {
    if (existingCoordinatorId !== actor.userId) {
      throw forbidden(`You can only ${action} your own events.`);
    }
  }

  function canViewDraft(eventCoordinatorId: number, currentUser?: EventActor | null) {
    return Boolean(
      currentUser &&
      currentUser.role === 'COORDINATOR' &&
      eventCoordinatorId === currentUser.userId,
    );
  }

  return {
    async list(filter?: EventFilterInput, currentUser?: EventActor | null) {
      const isCoordinator = currentUser?.role === 'COORDINATOR';
      const repoFilter: EventFilterInput = {
        ...filter,
        ...(isCoordinator ? { coordinatorId: currentUser.userId } : {}),
        ...(!isCoordinator && filter?.status === 'DRAFT' ? { status: undefined } : {}),
      };

      const items = await repository.list(repoFilter);
      const visibleItems = items.filter((item) => {
        if (item.status !== 'DRAFT') return true;
        return canViewDraft(item.coordinatorId, currentUser);
      });
      return visibleItems.map(serializeEvent);
    },
    async search(input: EventSearchInput = {}, actor: EventActor) {
      const filters = parseInput(
        eventSearchSchema,
        {
          search: input.filter?.search ?? undefined,
          status: input.filter?.status ?? undefined,
          categoryId: input.filter?.categoryId ?? undefined,
          location: input.filter?.location ?? undefined,
          startDateFrom: input.filter?.startDateFrom ?? undefined,
          startDateTo: input.filter?.startDateTo ?? undefined,
          endDateFrom: input.filter?.endDateFrom ?? undefined,
          endDateTo: input.filter?.endDateTo ?? undefined,
          page: input.page?.page ?? undefined,
          limit: input.page?.limit ?? undefined,
          sortField: input.sort?.field ?? undefined,
          sortDirection: input.sort?.direction ?? undefined,
        },
        'Invalid event search input.',
      );

      const result = await repository.search(
        filters,
        actor.role === 'COORDINATOR' ? { coordinatorId: actor.userId } : undefined,
      );
      return {
        items: result.items.map(serializeEvent),
        totalCount: result.totalCount,
        page: filters.page,
        limit: filters.limit,
        hasMore: filters.page * filters.limit < result.totalCount,
      };
    },

    async getById(id: number, currentUser?: EventActor | null) {
      const item = await repository.findById(id);
      if (!item) return null;

      if (currentUser?.role === 'COORDINATOR') {
        ensureOwner(item.coordinatorId, currentUser, 'view');
        return serializeEvent(item);
      }

      if (item.status === 'DRAFT') {
        return null;
      }
      return serializeEvent(item);
    },

    listCategories() {
      return repository.listCategories();
    },

    async create(input: CreateEventServiceInput, actor: EventActor) {
      const title = input.title.trim();
      const location = input.location.trim();
      const address = input.address.trim();

      if (!title) throw badUserInput('Event title cannot be empty.');
      if (!location) throw badUserInput('Event location cannot be empty.');
      if (!address) throw badUserInput('Event address cannot be empty.');

      const startDate = parseDateValue(input.startDate, 'startDate');
      const endDate = parseDateValue(input.endDate, 'endDate');
      ensureDateRange(startDate, endDate);

      const ownerId = actor.userId;

      await Promise.all([validateCoordinator(ownerId), validateCategory(input.categoryId)]);

      const initialStatus: EventStatus = input.status ?? 'DRAFT';
      if (initialStatus !== 'DRAFT') {
        assertEventStatusTransition({
          from: 'DRAFT',
          to: initialStatus,
          actor,
          isOwner: true,
          startDate,
          endDate,
        });
      }
      const created = await repository.create({
        coordinatorId: ownerId,
        categoryId: input.categoryId,
        title,
        description: input.description ?? null,
        location,
        address,
        startDate,
        endDate,
        status: initialStatus,
      });

      return serializeEvent(created);
    },

    async update(id: number, input: UpdateEventServiceInput, actor: EventActor) {
      const existing = await repository.findById(id);
      if (!existing) {
        throw notFound(`Event with id ${id} was not found.`);
      }

      ensureOwner(existing.coordinatorId, actor, 'update');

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

      const dateChanged =
        (input.startDate !== undefined &&
          input.startDate !== null &&
          nextStartDate.getTime() !== existing.startDate.getTime()) ||
        (input.endDate !== undefined &&
          input.endDate !== null &&
          nextEndDate.getTime() !== existing.endDate.getTime());
      let nextStatus: EventStatus | undefined;
      if (input.status !== undefined && input.status !== null) {
        assertEventStatusTransition({
          from: existing.status,
          to: input.status,
          actor,
          isOwner: actor.role === 'COORDINATOR' && existing.coordinatorId === actor.userId,
          startDate: nextStartDate,
          endDate: nextEndDate,
        });
        nextStatus = input.status;
      } else if (dateChanged) {
        const resolved = resolveStatusFromShifts({
          current: existing.status,
          shifts: existing.shifts,
          fallbackStart: nextStartDate,
          fallbackEnd: nextEndDate,
        });
        if (resolved !== existing.status) nextStatus = resolved;
      }
      const updated = await repository.update(id, {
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
        ...(nextStatus !== undefined ? { status: nextStatus } : {}),
      });

      return serializeEvent(updated);
    },

    async delete(id: number, actor: EventActor) {
      const existing = await repository.findById(id);
      if (!existing) {
        throw notFound(`Event with id ${id} was not found.`);
      }

      ensureOwner(existing.coordinatorId, actor, 'delete');
      if (existing.status !== 'DRAFT') {
        throw badUserInput(
          'Only DRAFT events can be deleted. Use CANCELLED status for published events.',
        );
      }
      await repository.delete(id);
      return true;
    },
  };
}
