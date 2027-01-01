import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createSchedulesService } from './schedules.service.js';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';

const shift = {
  id: 7,
  eventId: 2,
  shiftName: 'Morning',
  quota: 2,
  shiftDate: toDbDate('2027-04-01'),
  startTime: toDbTime('09:00'),
  endTime: toDbTime('11:00'),
};

function setup(waitlistedAt: Date | null) {
  const existing = {
    volunteerId: 9,
    shiftId: 7,
    shift,
    isAssigned: false,
    waitlistedAt,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const schedule = {
    findUnique: vi.fn().mockResolvedValue(existing),
    count: vi.fn().mockResolvedValue(0),
    update: vi.fn(({ data }: { data: Partial<typeof existing> }) =>
      Promise.resolve({ ...existing, ...data }),
    ),
    findMany: vi.fn().mockResolvedValue([]),
  };
  const tx = { schedule, $queryRaw: vi.fn() };
  const prisma = {
    $transaction: vi.fn((write: (client: typeof tx) => Promise<unknown>) => write(tx)),
  } as unknown as PrismaClient;
  return { service: createSchedulesService(prisma), tx, schedule };
}

describe('coordinator schedule updates', () => {
  it('rejects direct assignment of a waitlisted volunteer before checking quota', async () => {
    const { service, schedule, tx } = setup(new Date());
    await expect(service.update(9, 7, { isAssigned: true })).rejects.toMatchObject({
      extensions: { code: 'CONFLICT', reason: 'USE_PROMOTE' },
    });
    expect(tx.$queryRaw.mock.calls.map((call) => call[1])).toEqual([9, 7]);
    expect(tx.$queryRaw).toHaveBeenCalledBefore(schedule.findUnique);
    expect(schedule.count).not.toHaveBeenCalled();
    expect(schedule.update).not.toHaveBeenCalled();
  });

  it('preserves the waitlist when editing notes', async () => {
    const { service, schedule } = setup(new Date());
    await expect(service.update(9, 7, { notes: 'Call later' })).resolves.toMatchObject({
      state: 'WAITLISTED',
      notes: 'Call later',
    });
    expect(schedule.update.mock.calls[0][0].data).toEqual({ notes: 'Call later' });
    expect(schedule.findMany).not.toHaveBeenCalled();
  });

  it('cleans up overlapping waitlists on a new assignment from inactive', async () => {
    const { service, schedule } = setup(null);
    await expect(service.update(9, 7, { isAssigned: true })).resolves.toMatchObject({
      state: 'ASSIGNED',
    });
    expect(schedule.update).toHaveBeenCalledBefore(schedule.findMany);
  });
});
