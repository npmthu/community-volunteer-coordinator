import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { computeExpectedEventStatus, syncEventStatuses } from './events.status-sync.js';

describe('events status sync', () => {
  it('transitions UPCOMING -> IN_PROGRESS -> COMPLETED based on shifts or fallback dates', () => {
    const shiftDate = new Date('2026-12-29T00:00:00.000Z');
    const start = new Date('1970-01-01T08:00:00.000Z');
    const end = new Date('1970-01-01T12:00:00.000Z');

    // Fallback dates: 2026-12-29 00:00:00+07:00 -> 2026-12-29 23:59:59.999+07:00
    expect(
      computeExpectedEventStatus({
        current: 'UPCOMING',
        shifts: [],
        fallbackStart: new Date('2026-12-29T00:00:00.000Z'),
        fallbackEnd: new Date('2026-12-29T00:00:00.000Z'),
        now: new Date('2026-12-28T16:59:00.000Z'), // 23:59 ngày 28/12 giờ VN
      }),
    ).toBe('UPCOMING');

    // Shift window: 08:00 - 12:00 giờ VN (01:00 - 05:00 UTC)
    expect(
      computeExpectedEventStatus({
        current: 'UPCOMING',
        shifts: [{ shiftDate, startTime: start, endTime: end }],
        fallbackStart: new Date('2026-12-01T00:00:00.000Z'),
        fallbackEnd: new Date('2026-12-02T00:00:00.000Z'),
        now: new Date('2026-12-29T03:00:00.000Z'), // 10:00 sáng 29/12 giờ VN
      }),
    ).toBe('IN_PROGRESS');

    expect(
      computeExpectedEventStatus({
        current: 'IN_PROGRESS',
        shifts: [{ shiftDate, startTime: start, endTime: end }],
        fallbackStart: shiftDate,
        fallbackEnd: shiftDate,
        now: new Date('2026-12-29T05:01:00.000Z'), // 12:01 trưa 29/12 giờ VN
      }),
    ).toBe('COMPLETED');
  });

  it('never mutates DRAFT, CANCELLED, or pulls back COMPLETED', () => {
    const shiftDate = new Date('2026-12-30T00:00:00.000Z');
    const start = new Date('1970-01-01T08:00:00.000Z');
    const end = new Date('1970-01-01T12:00:00.000Z');
    const now = new Date('2026-12-29T00:00:00.000Z');

    for (const status of ['DRAFT', 'CANCELLED', 'COMPLETED'] as const) {
      expect(
        computeExpectedEventStatus({
          current: status,
          shifts: [{ shiftDate, startTime: start, endTime: end }],
          fallbackStart: shiftDate,
          fallbackEnd: shiftDate,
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
        startDate: new Date('2026-12-29T00:00:00.000Z'),
        endDate: new Date('2026-12-29T00:00:00.000Z'),
        shifts: [],
      },
      {
        id: 2,
        status: 'IN_PROGRESS',
        startDate: new Date('2026-12-29T00:00:00.000Z'),
        endDate: new Date('2026-12-29T00:00:00.000Z'),
        shifts: [],
      },
    ]);
    const update = vi.fn().mockResolvedValue({});
    const prisma = { event: { findMany, update } } as unknown as PrismaClient;

    // 2026-12-30T00:00:00.000Z = 07:00 sáng ngày 30/12 giờ VN (đã qua hết ngày 29/12)
    const result = await syncEventStatuses(prisma, new Date('2026-12-30T00:00:00.000Z'));

    expect(result).toEqual({ scanned: 2, updatedCount: 2 });
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('keeps an upcoming shift open for planning and QR check-in before the Vietnam start time', async () => {
    const shiftDate = new Date('2027-01-02T00:00:00.000Z');
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 1,
        status: 'UPCOMING',
        startDate: shiftDate,
        endDate: shiftDate,
        shifts: [
          {
            shiftDate,
            startTime: new Date('1970-01-01T08:00:00.000Z'),
            endTime: new Date('1970-01-01T10:00:00.000Z'),
          },
        ],
      },
    ]);
    const update = vi.fn();
    const prisma = { event: { findMany, update } } as unknown as PrismaClient;

    await syncEventStatuses(prisma, new Date('2027-01-02T00:30:00.000Z'));
    expect(update).not.toHaveBeenCalled();
    await syncEventStatuses(prisma, new Date('2027-01-02T01:00:00.000Z'));
    expect(update).toHaveBeenCalledWith({ where: { id: 1 }, data: { status: 'IN_PROGRESS' } });
  });
});
