import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { computeExpectedEventStatus, syncEventStatuses } from './events.status-sync.js';

describe('events status sync', () => {
  it('transitions UPCOMING -> IN_PROGRESS -> COMPLETED based on shifts or fallback dates', () => {
    const start = new Date('2026-12-29T08:00:00.000Z');
    const end = new Date('2026-12-29T12:00:00.000Z');

    expect(
      computeExpectedEventStatus({
        current: 'UPCOMING',
        shifts: [],
        fallbackStart: start,
        fallbackEnd: end,
        now: new Date('2026-12-29T07:59:00.000Z'),
      }),
    ).toBe('UPCOMING');

    expect(
      computeExpectedEventStatus({
        current: 'UPCOMING',
        shifts: [{ startTime: start, endTime: end }],
        fallbackStart: new Date('2026-12-01T00:00:00.000Z'),
        fallbackEnd: new Date('2026-12-02T00:00:00.000Z'),
        now: new Date('2026-12-29T10:00:00.000Z'),
      }),
    ).toBe('IN_PROGRESS');

    expect(
      computeExpectedEventStatus({
        current: 'IN_PROGRESS',
        shifts: [{ startTime: start, endTime: end }],
        fallbackStart: start,
        fallbackEnd: end,
        now: new Date('2026-12-29T12:01:00.000Z'),
      }),
    ).toBe('COMPLETED');
  });

  it('never mutates DRAFT, CANCELLED, or pulls back COMPLETED', () => {
    const start = new Date('2026-12-30T08:00:00.000Z');
    const end = new Date('2026-12-30T12:00:00.000Z');
    const now = new Date('2026-12-29T00:00:00.000Z');

    for (const status of ['DRAFT', 'CANCELLED', 'COMPLETED'] as const) {
      expect(
        computeExpectedEventStatus({
          current: status,
          shifts: [{ startTime: start, endTime: end }],
          fallbackStart: start,
          fallbackEnd: end,
          now,
        }),
      ).toBe(status);
    }
  });

  it('updates only events whose status actually changed', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 1,
        status: 'UPCOMING',
        startDate: new Date('2026-12-29T08:00:00.000Z'),
        endDate: new Date('2026-12-29T12:00:00.000Z'),
        shifts: [],
      },
      {
        id: 2,
        status: 'IN_PROGRESS',
        startDate: new Date('2026-12-29T08:00:00.000Z'),
        endDate: new Date('2026-12-29T12:00:00.000Z'),
        shifts: [],
      },
    ]);
    const update = vi.fn().mockResolvedValue({});
    const prisma = { event: { findMany, update } } as unknown as PrismaClient;

    const result = await syncEventStatuses(prisma, new Date('2026-12-29T13:00:00.000Z'));

    expect(result).toEqual({ scanned: 2, updatedCount: 2 });
    expect(update).toHaveBeenCalledTimes(2);
  });
});
