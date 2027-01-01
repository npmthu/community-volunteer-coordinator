import type { Prisma, PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import { createSchedulesRepository } from './schedules.repository.js';

const repository = createSchedulesRepository({} as PrismaClient);
const shiftDate = toDbDate('2027-04-01');
function shift(id: number, start: string, end: string) {
  return { id, shiftDate, startTime: toDbTime(start), endTime: toDbTime(end) };
}

function setup() {
  const schedule = {
    findMany: vi.fn(),
    updateMany: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
  };
  const tx = { schedule } as unknown as Prisma.TransactionClient;
  return { tx, schedule };
}

describe('schedule transitions', () => {
  it('clears the timestamp on signup and cancellation, preserving only a new cancellation note', async () => {
    const { tx, schedule } = setup();
    const where = { volunteerId_shiftId: { volunteerId: 9, shiftId: 7 } };
    await repository.activateOrCreate(tx, 9, 7);
    expect(schedule.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        update: { isAssigned: true, waitlistedAt: null, notes: null },
        create: { volunteerId: 9, shiftId: 7, isAssigned: true, waitlistedAt: null },
      }),
    );
    await repository.deactivate(tx, 9, 7, 'Unavailable');
    expect(schedule.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where,
        data: { isAssigned: false, waitlistedAt: null, notes: 'Unavailable' },
      }),
    );
  });

  it('clears only overlapping waitlists across events and keeps touching shifts', async () => {
    const { tx, schedule } = setup();
    const waiting = { volunteerId: 9, isAssigned: false, waitlistedAt: { not: null } };
    schedule.findMany.mockResolvedValue([
      { shiftId: 8, shift: shift(8, '08:00', '09:00') },
      { shiftId: 9, shift: shift(9, '08:30', '10:00') },
      { shiftId: 10, shift: shift(10, '09:30', '10:30') },
      { shiftId: 11, shift: shift(11, '11:00', '12:00') },
    ]);
    await repository.clearOverlappingWaitlists(tx, 9, shift(7, '09:00', '11:00'));
    expect(schedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { ...waiting, shiftId: { not: 7 }, shift: { shiftDate } },
      }),
    );
    expect(schedule.updateMany).toHaveBeenCalledWith({
      where: { ...waiting, shiftId: { in: [9, 10] } },
      data: { waitlistedAt: null },
    });
  });

  it('skips the write when the volunteer has no overlapping waitlist', async () => {
    const { tx, schedule } = setup();
    schedule.findMany.mockResolvedValue([{ shiftId: 8, shift: shift(8, '12:00', '13:00') }]);
    await repository.clearOverlappingWaitlists(tx, 9, shift(7, '09:00', '11:00'));
    expect(schedule.updateMany).not.toHaveBeenCalled();
  });
});
