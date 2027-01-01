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
  shiftSkills: [],
  schedules: [],
};

function available(
  waiting: boolean,
  assigned: boolean,
  status = 'ACTIVE',
  volunteerSkills: { skillId: number }[] = [],
) {
  const prisma = {
    user: {
      findUnique: vi.fn().mockResolvedValue({
        status,
        volunteerSkills,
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
          { ...shift, id: 5, shiftSkills: [{ skillId: 2 }, { skillId: 3 }] },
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
    { id: 5, canJoinWaitlist: true, canApply: false, slotsLeft: 1 },
  ]);
  expect(await list({ onlyAvailable: true }, context)).toEqual([rows[0]]);
});

it('blocks waitlist joins on conflicts and inactive accounts', async () => {
  for (const list of [available(false, true), available(false, false, 'INACTIVE')]) {
    const shifts = await list({}, context);
    expect(shifts.some((row) => row.canJoinWaitlist)).toBe(false);
  }
});

it('allows direct signup with one matching skill and keeps waitlists open without a match', async () => {
  const noMatch = available(false, false, 'ACTIVE', [{ skillId: 1 }]);
  const oneMatch = available(false, false, 'ACTIVE', [{ skillId: 3 }]);
  expect((await noMatch({}, context)).find((row) => row.id === 5)).toMatchObject({
    canApply: false,
    canJoinWaitlist: true,
  });
  expect((await oneMatch({ onlyAvailable: true }, context)).map((row) => row.id)).toEqual([1, 5]);
});
