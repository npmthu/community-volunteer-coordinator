import type { PrismaClient } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDashboardService } from './dashboard.service.js';
import type { createDashboardRepository } from './dashboard.repository.js';
import type { DashboardUpcomingEventRecord } from './dashboard.types.js';

type Repository = ReturnType<typeof createDashboardRepository>;
const coordinatorId = 1;
const mockEvent: DashboardUpcomingEventRecord = {
  eventId: 101,
  title: 'Community Clean-up',
  categoryName: 'Environment',
  location: 'Community Park',
  address: 'Ho Chi Minh City',
  startDate: new Date('2026-12-20T00:00:00.000Z'),
  endDate: new Date('2026-12-21T00:00:00.000Z'),
  status: 'UPCOMING',
  totalShifts: 2,
  totalQuota: 15,
  assignedCount: 12,
};

const getUpcomingEvents = vi.fn<Repository['getUpcomingEvents']>();
const repository = { getUpcomingEvents } as unknown as Repository;
const prisma = {} as PrismaClient;
const service = createDashboardService(prisma, repository);
const today = new Date('2026-12-13T00:00:00.000Z');

function mockStaffing(totalQuota: number, assignedCount: number) {
  getUpcomingEvents.mockResolvedValue([
    { ...mockEvent, totalQuota, assignedCount, totalShifts: totalQuota === 0 ? 0 : 2 },
  ]);
}

describe('dashboard upcoming events service', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-13T03:00:00.000Z'));
    getUpcomingEvents.mockReset();
    getUpcomingEvents.mockResolvedValue([mockEvent]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('UE-SVC-01 - uses the default limit', async () => {
    await service.getUpcomingEvents(coordinatorId);
    expect(getUpcomingEvents).toHaveBeenCalledExactlyOnceWith(coordinatorId, today, 5);
  });

  it('UE-SVC-02 - passes custom limit and coordinator scope', async () => {
    await service.getUpcomingEvents(2, 3);
    expect(getUpcomingEvents).toHaveBeenCalledExactlyOnceWith(2, today, 3);
  });

  it('UE-SVC-03 - accepts minimum limit', async () => {
    await service.getUpcomingEvents(coordinatorId, 1);
    expect(getUpcomingEvents).toHaveBeenCalledWith(coordinatorId, today, 1);
  });

  it('UE-SVC-04 - accepts maximum limit', async () => {
    await service.getUpcomingEvents(coordinatorId, 20);
    expect(getUpcomingEvents).toHaveBeenCalledWith(coordinatorId, today, 20);
  });

  it('UE-SVC-05 - rejects invalid limits before querying', async () => {
    for (const limit of [0, -1, 21, 2.5, NaN, Infinity]) {
      await expect(service.getUpcomingEvents(coordinatorId, limit)).rejects.toMatchObject({
        extensions: { code: 'BAD_USER_INPUT' },
      });
    }
    expect(getUpcomingEvents).not.toHaveBeenCalled();
  });

  it('UE-SVC-06 - uses Vietnam date before local midnight', async () => {
    vi.setSystemTime(new Date('2026-12-12T16:59:59.999Z'));
    await service.getUpcomingEvents(coordinatorId);
    expect(getUpcomingEvents).toHaveBeenCalledWith(
      coordinatorId,
      new Date('2026-12-12T00:00:00.000Z'),
      5,
    );
  });

  it('UE-SVC-07 - advances Vietnam date at local midnight', async () => {
    vi.setSystemTime(new Date('2026-12-12T17:00:00.000Z'));
    await service.getUpcomingEvents(coordinatorId);
    expect(getUpcomingEvents).toHaveBeenCalledWith(coordinatorId, today, 5);
  });

  it('UE-SVC-08 - formats dates and preserves event fields', async () => {
    const result = await service.getUpcomingEvents(coordinatorId);
    expect(result).toEqual([
      {
        ...mockEvent,
        startDate: '2026-12-20',
        endDate: '2026-12-21',
        staffingRate: 80,
      },
    ]);
  });

  it('UE-SVC-09 - calculates staffing rate', async () => {
    const result = await service.getUpcomingEvents(coordinatorId);
    expect(result[0]?.staffingRate).toBe(80);
  });

  it('UE-SVC-10 - rounds staffing rate to two decimal places', async () => {
    mockStaffing(3, 2);
    const result = await service.getUpcomingEvents(coordinatorId);
    expect(result[0]?.staffingRate).toBe(66.67);
  });

  it('UE-SVC-11 - returns zero when no volunteers are assigned', async () => {
    mockStaffing(10, 0);
    const result = await service.getUpcomingEvents(coordinatorId);
    expect(result[0]?.staffingRate).toBe(0);
  });

  it('UE-SVC-12 - returns null when quota is zero', async () => {
    mockStaffing(0, 0);
    const result = await service.getUpcomingEvents(coordinatorId);
    expect(result[0]).toMatchObject({
      totalShifts: 0,
      totalQuota: 0,
      assignedCount: 0,
      staffingRate: null,
    });
  });

  it('UE-SVC-13 - preserves staffing rates above 100 percent', async () => {
    mockStaffing(10, 12);
    const result = await service.getUpcomingEvents(coordinatorId);
    expect(result[0]?.staffingRate).toBe(120);
  });

  it('UE-SVC-14 - returns an empty event list', async () => {
    getUpcomingEvents.mockResolvedValue([]);
    await expect(service.getUpcomingEvents(coordinatorId)).resolves.toEqual([]);
  });

  it('UE-SVC-15 - propagates repository failures', async () => {
    const error = new Error('Database connection failed');
    getUpcomingEvents.mockRejectedValue(error);
    await expect(service.getUpcomingEvents(coordinatorId)).rejects.toBe(error);
  });
});
