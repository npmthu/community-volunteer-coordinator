import type { Prisma, PrismaClient } from '@prisma/client';
import { expect, it, vi } from 'vitest';
import { createWaitlistRepository } from './waitlist.repository.js';

const repository = createWaitlistRepository({} as PrismaClient);
function setup() {
  const schedule = {
    updateManyAndReturn: vi.fn().mockResolvedValue([]),
    createManyAndReturn: vi.fn().mockResolvedValue([]),
    findMany: vi.fn(),
  };
  const shift = { findMany: vi.fn() };
  const query = vi.fn().mockResolvedValue([{ shift_id: 2 }, { shift_id: 7 }]);
  const tx = { schedule, shift, $queryRaw: query } as unknown as Prisma.TransactionClient;
  return { tx, schedule, shift, query };
}

it('locks shifts in event scope and excludes assigned or already waiting rows', async () => {
  const { tx, query, shift } = setup();
  const ids = await repository.lockEventShifts(tx, 5);
  expect(query.mock.calls[0][0].join(' ')).toContain('ORDER BY "shift_id" FOR UPDATE');
  expect(query.mock.calls[0][1]).toBe(5);
  await repository.findEventCandidates(tx, 9, ids);
  expect(shift.findMany.mock.calls[0][0].where).toEqual({
    id: { in: [2, 7] },
    schedules: {
      none: { volunteerId: 9, OR: [{ isAssigned: true }, { waitlistedAt: { not: null } }] },
    },
  });
});

it('uses assigned shifts across all events for the volunteer on the selected dates', async () => {
  const { tx, schedule } = setup();
  const dates = [new Date('2027-01-02')];
  await repository.findAssignedOnDates(tx, 9, dates);
  expect(schedule.findMany.mock.calls[0][0].where).toEqual({
    volunteerId: 9,
    isAssigned: true,
    shift: { shiftDate: { in: dates } },
  });
});

it('revives inactive rows without notes and creates missing entries explicitly unassigned', async () => {
  const { tx, schedule } = setup();
  const waitlistedAt = new Date();
  schedule.updateManyAndReturn.mockResolvedValue([{ shiftId: 7 }]);
  schedule.createManyAndReturn.mockResolvedValue([{ shiftId: 2 }]);
  const result = await repository.joinWaitlists(tx, 9, [2, 7], waitlistedAt);
  expect(schedule.updateManyAndReturn.mock.calls[0][0]).toMatchObject({
    where: { volunteerId: 9, shiftId: { in: [2, 7] }, isAssigned: false, waitlistedAt: null },
    data: { waitlistedAt, notes: null },
  });
  expect(schedule.createManyAndReturn.mock.calls[0][0]).toMatchObject({
    data: [2, 7].map((shiftId) => ({ volunteerId: 9, shiftId, isAssigned: false, waitlistedAt })),
    skipDuplicates: true,
  });
  expect(result).toEqual([{ shiftId: 2 }, { shiftId: 7 }]);
});

it('guards leave and promotion writes against missing, inactive or assigned rows', async () => {
  const { tx, schedule } = setup();
  const waiting = { volunteerId: 9, isAssigned: false, waitlistedAt: { not: null } };
  await repository.leaveWaitlists(tx, 9, [2, 7]);
  await expect(repository.promote(tx, 9, 7)).resolves.toBeUndefined();
  const [leave, promote] = schedule.updateManyAndReturn.mock.calls;
  expect(leave[0].where).toEqual({ ...waiting, shiftId: { in: [2, 7] } });
  expect(leave[0].data).toEqual({ waitlistedAt: null });
  expect(promote[0].where).toEqual({ ...waiting, shiftId: 7 });
  expect(promote[0].data).toEqual({ isAssigned: true, waitlistedAt: null, notes: null });
  expect(schedule.createManyAndReturn).not.toHaveBeenCalled();
});
