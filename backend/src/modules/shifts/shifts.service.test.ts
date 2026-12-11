import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createShiftsService, type UpdateShiftInput } from './shifts.service.js';
import type { createShiftsRepository } from './shifts.repository.js';

type Repository = ReturnType<typeof createShiftsRepository>;

function createMockRepository(overrides: Partial<Repository>): Repository {
  return {
    findById: vi.fn(),
    findByEventId: vi.fn(),
    findEventById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    countActiveSignups: vi.fn(),
    countSchedules: vi.fn(),
    countActiveSignupsByShiftIds: vi.fn(),
    ...overrides,
  } as unknown as Repository;
}

const prisma = {} as PrismaClient;
const owner = { currentUser: { id: 'coordinator-1', role: 'COORDINATOR' as const } };
const volunteer = { currentUser: { id: 'volunteer-1', role: 'VOLUNTEER' as const } };

const event = {
  id: 'event-1',
  title: 'Drive',
  description: '',
  status: 'ACTIVE',
  coordinatorId: 'coordinator-1',
  startDate: new Date('2026-12-12T00:00:00.000Z'),
  endDate: new Date('2026-12-20T00:00:00.000Z'),
  createdAt: new Date(),
  updatedAt: new Date(),
};

const shift = {
  id: 'shift-1',
  eventId: 'event-1',
  name: 'Morning',
  shiftDate: new Date('2026-12-12T00:00:00.000Z'),
  startTime: new Date('1970-01-01T08:00:00.000Z'),
  endTime: new Date('1970-01-01T10:00:00.000Z'),
  quota: 4,
  description: null,
  expRequired: false,
  qrToken: null,
  qrExpiresAt: null,
  status: 'OPEN' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  event,
};

describe('shift service', () => {
  it('rejects non-owner coordinators and volunteer roles', async () => {
    const repository = createMockRepository({
      findEventById: vi.fn().mockResolvedValue(event),
    });
    const service = createShiftsService(prisma, repository);
    await expect(
      service.createShift(
        {
          eventId: event.id,
          name: 'Morning',
          shiftDate: '2026-12-12',
          startTime: '08:00',
          endTime: '10:00',
          quota: 2,
        },
        volunteer,
      ),
    ).rejects.toMatchObject({ extensions: { code: 'FORBIDDEN' } });
    await expect(
      service.createShift(
        {
          eventId: event.id,
          name: 'Morning',
          shiftDate: '2026-12-12',
          startTime: '08:00',
          endTime: '10:00',
          quota: 2,
        },
        { currentUser: { id: 'coordinator-2', role: 'COORDINATOR' } },
      ),
    ).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });
  });

  it('rejects dates outside the event range and reversed times', async () => {
    const repository = createMockRepository({
      findEventById: vi.fn().mockResolvedValue(event),
    });
    const service = createShiftsService(prisma, repository);
    await expect(
      service.createShift(
        {
          eventId: event.id,
          name: 'Morning',
          shiftDate: '2026-12-21',
          startTime: '08:00',
          endTime: '10:00',
          quota: 2,
        },
        owner,
      ),
    ).rejects.toMatchObject({ extensions: { code: 'BAD_USER_INPUT' } });
    await expect(
      service.createShift(
        {
          eventId: event.id,
          name: 'Morning',
          shiftDate: '2026-12-12',
          startTime: '10:00',
          endTime: '09:00',
          quota: 2,
        },
        owner,
      ),
    ).rejects.toMatchObject({ extensions: { code: 'BAD_USER_INPUT' } });
  });

  it('rejects cancelled shifts and delete requests with schedules', async () => {
    const repository = createMockRepository({
      findById: vi.fn().mockResolvedValue({ ...shift, status: 'CANCELLED' }),
      findEventById: vi.fn().mockResolvedValue(event),
      countSchedules: vi.fn().mockResolvedValue(2),
    });
    const service = createShiftsService(prisma, repository);
    await expect(
      service.updateShift('shift-1', {} satisfies UpdateShiftInput, owner),
    ).rejects.toMatchObject({
      extensions: { code: 'CONFLICT' },
    });
    await expect(service.deleteShift('shift-1', owner)).rejects.toMatchObject({
      extensions: { code: 'CONFLICT' },
    });
  });

  it('allows delete when there are no schedules', async () => {
    const repository = createMockRepository({
      findById: vi.fn().mockResolvedValue(shift),
      findEventById: vi.fn().mockResolvedValue(event),
      countSchedules: vi.fn().mockResolvedValue(0),
      delete: vi.fn().mockResolvedValue(shift),
    });
    const service = createShiftsService(prisma, repository);
    await expect(service.deleteShift('shift-1', owner)).resolves.toBe(true);
  });

  it('hides DRAFT events from non-owners', async () => {
    const draftEvent = { ...event, status: 'DRAFT' };
    const repository = createMockRepository({
      findEventById: vi.fn().mockResolvedValue(draftEvent),
      findById: vi.fn().mockResolvedValue({ ...shift, event: draftEvent }),
    });
    const service = createShiftsService(prisma, repository);
    await expect(service.getShift('shift-1', { currentUser: null })).resolves.toBeNull();
  });

  it('rejects quota below active sign-ups through the repository', async () => {
    const repository = createMockRepository({
      findById: vi.fn().mockResolvedValue(shift),
      findEventById: vi.fn().mockResolvedValue(event),
      update: vi.fn().mockRejectedValue(new Error('Quota cannot be lower than active sign-ups')),
    });
    const service = createShiftsService(prisma, repository);
    await expect(service.updateShift('shift-1', { quota: 1 }, owner)).rejects.toThrow();
  });
});
