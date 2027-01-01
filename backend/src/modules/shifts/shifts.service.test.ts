import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createShiftsService } from './shifts.service.js';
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
const owner = { currentUser: { userId: 1, role: 'COORDINATOR' as const } };
const volunteer = { currentUser: { userId: 2, role: 'VOLUNTEER' as const } };
const event = {
  id: 1,
  coordinatorId: 1,
  categoryId: 1,
  title: 'Drive',
  description: null,
  location: 'HCMC',
  address: 'HCMC',
  startDate: new Date('2026-12-12T00:00:00.000Z'),
  endDate: new Date('2026-12-20T00:00:00.000Z'),
  status: 'UPCOMING' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const shift = {
  id: 1,
  eventId: 1,
  shiftName: 'Morning',
  shiftDate: new Date('2026-12-12T00:00:00.000Z'),
  startTime: new Date('1970-01-01T08:00:00.000Z'),
  endTime: new Date('1970-01-01T10:00:00.000Z'),
  quota: 4,
  description: null,
  expRequired: false,
  qrToken: null,
  qrExpiresAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  event,
};

describe('shift service', () => {
  const input = {
    eventId: 1,
    shiftName: 'Morning',
    shiftDate: '2026-12-12',
    startTime: '08:00',
    endTime: '10:00',
    quota: 4,
  };

  it('deduplicates skills before applying the limit on create and update', async () => {
    const repository = createMockRepository({
      findById: vi.fn().mockResolvedValue(shift),
      findEventById: vi.fn().mockResolvedValue(event),
    });
    const service = createShiftsService(prisma, repository);
    const skillIds = [3, 1, 2, 1];
    await service.createShift({ ...input, skillIds }, owner);
    await service.updateShift(1, { skillIds }, owner);
    const expected = expect.objectContaining({ skillIds: [3, 1, 2] });
    expect(repository.create).toHaveBeenCalledWith(expected);
    expect(repository.update).toHaveBeenCalledWith(1, expected);
  });

  it('rejects more than three distinct required skills on both paths', async () => {
    const repository = createMockRepository({
      findById: vi.fn().mockResolvedValue(shift),
      findEventById: vi.fn().mockResolvedValue(event),
    });
    const service = createShiftsService(prisma, repository);
    const skillIds = [1, 1, 2, 3, 4];
    const expected = { extensions: { code: 'BAD_USER_INPUT', reason: 'TOO_MANY_SKILLS' } };
    await expect(service.createShift({ ...input, skillIds }, owner)).rejects.toMatchObject(
      expected,
    );
    await expect(service.updateShift(1, { skillIds }, owner)).rejects.toMatchObject(expected);
    expect(repository.create).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('rejects volunteer and non-owner coordinators', async () => {
    const repository = createMockRepository({
      findEventById: vi.fn().mockResolvedValue(event),
    });
    const service = createShiftsService(prisma, repository);
    await expect(
      service.createShift(
        {
          eventId: 1,
          shiftName: 'Morning',
          shiftDate: '2026-12-12',
          startTime: '08:00',
          endTime: '10:00',
          quota: 2,
        },
        volunteer,
      ),
    ).rejects.toMatchObject({ extensions: { code: 'FORBIDDEN' } });
  });

  it('rejects dates outside the event range and reversed times', async () => {
    const repository = createMockRepository({
      findEventById: vi.fn().mockResolvedValue(event),
    });
    const service = createShiftsService(prisma, repository);
    await expect(
      service.createShift(
        {
          eventId: 1,
          shiftName: 'Morning',
          shiftDate: '2026-12-21',
          startTime: '08:00',
          endTime: '10:00',
          quota: 2,
        },
        owner,
      ),
    ).rejects.toMatchObject({ extensions: { code: 'BAD_USER_INPUT' } });
  });

  it('blocks delete when schedules exist and allows delete when none exist', async () => {
    const populated = createMockRepository({
      findById: vi.fn().mockResolvedValue(shift),
      findEventById: vi.fn().mockResolvedValue(event),
      countSchedules: vi.fn().mockResolvedValue(2),
    });
    await expect(
      createShiftsService(prisma, populated).deleteShift(1, owner),
    ).rejects.toMatchObject({ extensions: { code: 'CONFLICT' } });

    const empty = createMockRepository({
      findById: vi.fn().mockResolvedValue(shift),
      findEventById: vi.fn().mockResolvedValue(event),
      countSchedules: vi.fn().mockResolvedValue(0),
      delete: vi.fn().mockResolvedValue(shift),
    });
    await expect(createShiftsService(prisma, empty).deleteShift(1, owner)).resolves.toBe(true);
  });

  it('hides DRAFT events from non-owners', async () => {
    const draftEvent = { ...event, status: 'DRAFT' as const };
    const repository = createMockRepository({
      findEventById: vi.fn().mockResolvedValue(draftEvent),
      findById: vi.fn().mockResolvedValue({ ...shift, event: draftEvent }),
    });
    await expect(
      createShiftsService(prisma, repository).getShift(1, { currentUser: null }),
    ).resolves.toBeNull();
  });
});
