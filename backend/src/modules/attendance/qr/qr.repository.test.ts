import type { Prisma, PrismaClient } from '@prisma/client';
import { EventStatus } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';

import { toDbDate, toDbTime } from '../../shifts/shifts.time.js';

import { createQRRepository, type QRShiftRecord } from './qr.repository.js';

const shiftId = 1;
const eventId = 2;
const coordinatorId = 3;

const qrToken = 'test-qr-token';
const qrExpiresAt = new Date('2026-12-20T01:00:00.000Z');

const shiftRecord: QRShiftRecord = {
  id: shiftId,
  eventId,
  shiftName: 'Morning Shift',
  shiftDate: toDbDate('2026-12-20'),
  startTime: toDbTime('08:00'),
  endTime: toDbTime('11:00'),
  qrToken: null,
  qrExpiresAt: null,
  event: {
    id: eventId,
    coordinatorId,
    title: 'Community Cleanup',
    status: EventStatus.UPCOMING,
    location: 'Ho Chi Minh City',
    address: 'Test Address',
  },
};

function setup() {
  const mockTx = {
    shift: {
      findUnique: vi.fn().mockResolvedValue(shiftRecord),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    $queryRaw: vi.fn().mockResolvedValue([]),
  };

  const tx = mockTx as unknown as Prisma.TransactionClient;

  const prisma = {
    shift: {
      findUnique: vi.fn().mockResolvedValue(shiftRecord),
    },
    $transaction: vi.fn(async (operation: (client: Prisma.TransactionClient) => Promise<unknown>) =>
      operation(tx),
    ),
  };

  const client = prisma as unknown as PrismaClient;
  const repository = createQRRepository(client);

  return { prisma, client, mockTx, tx, repository };
}

describe('QR repository', () => {
  it('QR-REPO-01 - retrieves shift and event information', async () => {
    const { prisma, client, repository } = setup();

    const result = await repository.findShift(client, shiftId);

    expect(prisma.shift.findUnique).toHaveBeenCalledWith({
      where: { id: shiftId },
      select: expect.objectContaining({
        qrToken: true,
        qrExpiresAt: true,
        event: {
          select: expect.objectContaining({
            coordinatorId: true,
            status: true,
          }),
        },
      }),
    });

    expect(result).toEqual(shiftRecord);
  });

  it('QR-REPO-02 - returns null for a missing shift', async () => {
    const { prisma, client, repository } = setup();

    prisma.shift.findUnique.mockResolvedValue(null);

    await expect(repository.findShift(client, shiftId)).resolves.toBeNull();
  });

  it('QR-REPO-03 - uses the transaction client', async () => {
    const { prisma, mockTx, repository } = setup();

    const result = await repository.withTransaction((tx) => repository.findShift(tx, shiftId));

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(mockTx.shift.findUnique).toHaveBeenCalledOnce();
    expect(prisma.shift.findUnique).not.toHaveBeenCalled();
    expect(result).toEqual(shiftRecord);
  });

  it('QR-REPO-04 - requests an event row lock', async () => {
    const { mockTx, tx, repository } = setup();

    await repository.lockEvent(tx, eventId);

    expect(mockTx.$queryRaw).toHaveBeenCalledOnce();

    const [query, id] = mockTx.$queryRaw.mock.calls[0];

    expect(query.join(' ')).toContain('FROM "events"');
    expect(query.join(' ')).toContain('WHERE "event_id"');
    expect(query.join(' ')).toContain('FOR UPDATE');
    expect(id).toBe(eventId);
  });

  it('QR-REPO-05 - requests a shift row lock', async () => {
    const { mockTx, tx, repository } = setup();

    await repository.lockShift(tx, shiftId);

    expect(mockTx.$queryRaw).toHaveBeenCalledOnce();

    const [query, id] = mockTx.$queryRaw.mock.calls[0];

    expect(query.join(' ')).toContain('FROM "shifts"');
    expect(query.join(' ')).toContain('WHERE "shift_id"');
    expect(query.join(' ')).toContain('FOR UPDATE');
    expect(id).toBe(shiftId);
  });

  it('QR-REPO-06 - saves QR with empty-field guards', async () => {
    const { mockTx, tx, repository } = setup();

    const result = await repository.saveQR(tx, shiftId, qrToken, qrExpiresAt);

    expect(mockTx.shift.updateMany).toHaveBeenCalledWith({
      where: {
        id: shiftId,
        qrToken: null,
        qrExpiresAt: null,
      },
      data: { qrToken, qrExpiresAt },
    });

    expect(result).toEqual({ count: 1 });
  });

  it('QR-REPO-07 - returns zero when no row is updated', async () => {
    const { mockTx, tx, repository } = setup();

    mockTx.shift.updateMany.mockResolvedValue({ count: 0 });

    await expect(repository.saveQR(tx, shiftId, qrToken, qrExpiresAt)).resolves.toEqual({
      count: 0,
    });
  });

  it('QR-REPO-08 - propagates database errors', async () => {
    const { mockTx, tx, repository } = setup();

    const error = new Error('Database unavailable');
    mockTx.shift.updateMany.mockRejectedValue(error);

    await expect(repository.saveQR(tx, shiftId, qrToken, qrExpiresAt)).rejects.toThrow(error);
  });

  it('QR-REPO-09 - propagates transaction errors', async () => {
    const { repository } = setup();

    const error = new Error('Transaction failed');

    await expect(
      repository.withTransaction(async () => {
        throw error;
      }),
    ).rejects.toThrow(error);
  });
});
