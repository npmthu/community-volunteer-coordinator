import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import { createSchedulePlanningService } from './schedule-planning.service.js';

const actor = { userId: 10, role: 'COORDINATOR' } as const;
const now = new Date('2027-01-01T01:00:00.000Z');
const shift = {
  id: 1,
  shiftName: 'Morning',
  shiftDate: toDbDate('2027-01-01'),
  startTime: toDbTime('08:01'),
  endTime: toDbTime('10:00'),
  quota: 2,
  expRequired: false,
  shiftSkills: [],
};

function setup() {
  const event = vi.fn().mockResolvedValue({ coordinatorId: actor.userId, status: 'UPCOMING' });
  const shifts = vi
    .fn()
    .mockResolvedValue([shift, { ...shift, id: 2, startTime: toDbTime('08:00') }]);
  const users = vi.fn().mockResolvedValue([
    {
      id: 7,
      fullName: 'An',
      status: 'ACTIVE',
      volunteerSkills: [],
      _count: { schedules: 0 },
      schedules: [{ shift, isAssigned: true, waitlistedAt: null }],
    },
  ]);
  const prisma = {
    event: { findUnique: event },
    shift: { findMany: shifts },
    user: { findMany: users },
  } as unknown as PrismaClient;
  const service = createSchedulePlanningService(prisma, () => now);
  return { service, event, shifts, users };
}

describe('schedule planning access and selection', () => {
  it('rejects anonymous, volunteer and invalid requests before reading data', async () => {
    const { service, event } = setup();
    await expect(service.plan(1, null)).rejects.toMatchObject({
      extensions: { code: 'UNAUTHENTICATED' },
    });
    await expect(service.plan(1, { ...actor, role: 'VOLUNTEER' })).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });
    await expect(service.plan(0, actor)).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });
    expect(event).not.toHaveBeenCalled();
  });

  it('does not read rosters for another coordinator or a missing event', async () => {
    const { service, event, shifts } = setup();
    await expect(service.plan(1, { ...actor, userId: 11 })).rejects.toMatchObject({
      extensions: { code: 'FORBIDDEN' },
    });
    event.mockResolvedValueOnce(null);
    await expect(service.plan(1, actor)).rejects.toMatchObject({
      extensions: { code: 'NOT_FOUND' },
    });
    expect(shifts).not.toHaveBeenCalled();
  });

  it.each(['DRAFT', 'CANCELLED', 'COMPLETED'])('excludes %s events', async (status) => {
    const { service, event, shifts } = setup();
    event.mockResolvedValueOnce({ coordinatorId: actor.userId, status });
    await expect(service.plan(1, actor)).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });
    expect(shifts).not.toHaveBeenCalled();
  });

  it.each(['UPCOMING', 'IN_PROGRESS'])(
    'loads the roster and waitlists only for future shifts of %s events',
    async (status) => {
      const { service, event, users } = setup();
      event.mockResolvedValueOnce({ coordinatorId: actor.userId, status });
      const plan = await service.plan(3, actor);
      expect(plan.metrics).toMatchObject({
        shiftsConsidered: 1,
        assigned: 1,
        openSlots: 1,
        flaggedAssignments: 0,
      });
      expect(users.mock.calls[0][0]).toMatchObject({
        where: {
          OR: [
            { schedules: { some: { shiftId: { in: [1] }, isAssigned: true } } },
            {
              role: 'VOLUNTEER',
              status: 'ACTIVE',
              schedules: {
                some: {
                  shiftId: { in: [1] },
                  isAssigned: false,
                  waitlistedAt: { not: null },
                },
              },
            },
          ],
        },
        select: {
          _count: {
            select: {
              schedules: {
                where: {
                  isAssigned: true,
                  attendance: { status: 'PRESENT' },
                  shift: {
                    OR: [
                      { shiftDate: { lt: shift.shiftDate } },
                      { shiftDate: shift.shiftDate, endTime: { lte: toDbTime('08:00') } },
                    ],
                  },
                },
              },
            },
          },
          schedules: {
            where: {
              OR: [
                { isAssigned: true, shift: { shiftDate: { in: [shift.shiftDate] } } },
                { shiftId: { in: [1] }, isAssigned: false, waitlistedAt: { not: null } },
              ],
            },
          },
        },
      });
    },
  );

  it('skips volunteer data if there are no future shifts', async () => {
    const { service, shifts, users } = setup();
    shifts.mockResolvedValueOnce([{ ...shift, startTime: toDbTime('07:59') }]);
    expect((await service.plan(1, actor)).shifts).toEqual([]);
    expect(users).not.toHaveBeenCalled();
  });
});
