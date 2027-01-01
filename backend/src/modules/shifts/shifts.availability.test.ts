import type { PrismaClient } from '@prisma/client';
import { expect, it, vi } from 'vitest';
import { createShiftsService } from './shifts.service.js';
import { toDbDate, toDbTime } from './shifts.time.js';

const now = () => new Date('2027-03-01T01:00Z');
const context = { currentUser: { role: 'VOLUNTEER' as const, userId: 9 }, now };
const shift = {
  shiftDate: toDbDate('2027-03-01'),
  startTime: toDbTime('09:00'),
  endTime: toDbTime('10:00'),
  quota: 1,
  id: 1,
  schedules: [],
};

function available(waiting: boolean, assigned: boolean, status = 'ACTIVE') {
  const prisma = {
    user: {
      findUnique: vi.fn().mockResolvedValue({
        status,
        schedules: [
          ...(waiting ? [{ shift, isAssigned: false, waitlistedAt: now() }] : []),
          ...(assigned
            ? [{ shift: { ...shift, id: 9 }, isAssigned: true, waitlistedAt: null }]
            : []),
        ],
      }),
    },
    shift: {
      findMany: vi
        .fn()
        .mockResolvedValue([
          shift,
          { ...shift, id: 2, schedules: [{ volunteerId: 8 }] },
          { ...shift, id: 3, schedules: [{ volunteerId: 9 }] },
          { ...shift, id: 4, startTime: toDbTime('08:00') },
        ]),
    },
  } as unknown as PrismaClient;
  return createShiftsService(prisma).listAvailableShiftsForVolunteer;
}

it('offers waiting even on full shifts, keeps direct signup and filters only by canApply', async () => {
  const list = available(true, false);
  const rows = await list({}, context);
  expect(rows).toMatchObject([
    { viewerWaitlisted: true, canJoinWaitlist: false, canApply: true, slotsLeft: 1 },
    { viewerWaitlisted: false, canJoinWaitlist: true, canApply: false, slotsLeft: 0 },
    { viewerSignedUp: true, canJoinWaitlist: false, canApply: false },
  ]);
  expect(await list({ onlyAvailable: true }, context)).toEqual([rows[0]]);
});

it('blocks waitlist joins on conflicts and inactive accounts', async () => {
  for (const list of [available(false, true), available(false, false, 'INACTIVE')]) {
    const shifts = await list({}, context);
    expect(shifts.some((row) => row.canJoinWaitlist)).toBe(false);
  }
});
