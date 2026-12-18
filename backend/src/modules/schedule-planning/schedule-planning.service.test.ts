import { ApplicationMode, EventStatus, UserRole, UserStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import {
  createSchedulePlanningService,
  type SubmittedDecision,
} from './schedule-planning.service.js';

const now = new Date('2026-12-18T00:00:00.000Z');
const appliedAt = new Date('2026-12-17T01:00:00.000Z');
const actor = { userId: 10, role: UserRole.COORDINATOR };

function makePrisma() {
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    event: {
      findUnique: vi.fn().mockResolvedValue({
        id: 1,
        coordinatorId: actor.userId,
        applicationMode: ApplicationMode.REVIEW,
        status: EventStatus.UPCOMING,
      }),
    },
    shift: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 1,
          eventId: 1,
          shiftDate: toDbDate('2026-12-19'),
          startTime: toDbTime('09:00'),
          endTime: toDbTime('11:00'),
          quota: 1,
          expRequired: false,
          shiftSkills: [],
        },
      ]),
    },
    schedule: {
      findMany: vi
        .fn()
        .mockResolvedValueOnce([
          { volunteerId: 2, shiftId: 1, status: 'PENDING', appliedAt },
          { volunteerId: 1, shiftId: 1, status: 'PENDING', appliedAt },
        ])
        .mockResolvedValue([]),
      update: vi.fn().mockResolvedValue({}),
    },
    user: {
      findMany: vi.fn().mockResolvedValue([
        { id: 1, status: UserStatus.ACTIVE, volunteerSkills: [] },
        { id: 2, status: UserStatus.ACTIVE, volunteerSkills: [] },
      ]),
    },
    attendance: { groupBy: vi.fn().mockResolvedValue([]) },
  };
  const prisma = {
    ...tx,
    $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) => callback(tx)),
  };
  return { prisma, tx };
}

const decision = (volunteerId: number, overrides: Partial<SubmittedDecision> = {}) => ({
  volunteerId,
  shiftId: 1,
  from: 'PENDING' as const,
  to: 'CONFIRMED' as const,
  ...overrides,
});

describe('createSchedulePlanningService', () => {
  let mocks: ReturnType<typeof makePrisma>;

  beforeEach(() => {
    mocks = makePrisma();
  });

  it('plans a REVIEW event without writing to the database', async () => {
    const service = createSchedulePlanningService(mocks.prisma as never, { now: () => now });
    const result = await service.plan(1, actor);

    expect(result.changes).toEqual([
      {
        volunteerId: 1,
        shiftId: 1,
        from: 'PENDING',
        to: 'CONFIRMED',
        reasonCode: 'FIRST_COME',
      },
      {
        volunteerId: 2,
        shiftId: 1,
        from: 'PENDING',
        to: 'WAITLISTED',
        reasonCode: 'SHIFT_FULL',
      },
    ]);
    expect(mocks.tx.schedule.update).not.toHaveBeenCalled();
  });

  it('rejects non-REVIEW and non-active events', async () => {
    mocks.tx.event.findUnique.mockResolvedValueOnce({
      id: 1,
      coordinatorId: actor.userId,
      applicationMode: ApplicationMode.INSTANT,
      status: EventStatus.UPCOMING,
    });
    const service = createSchedulePlanningService(mocks.prisma as never, { now: () => now });

    await expect(service.plan(1, actor)).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT', reason: 'PLANNING_UNAVAILABLE' },
    });
  });

  it('locks users before shifts in ascending id order and keeps appliedAt', async () => {
    const service = createSchedulePlanningService(mocks.prisma as never, { now: () => now });

    await service.apply(1, [decision(2, { to: 'WAITLISTED' }), decision(1)], actor);

    const locked = mocks.tx.$queryRaw.mock.calls.map((call) => ({
      sql: call[0].join('?'),
      values: call.slice(1),
    }));
    expect(locked).toEqual([
      {
        sql: 'SELECT "user_id" FROM "users" WHERE "user_id" = ? FOR UPDATE',
        values: [1],
      },
      {
        sql: 'SELECT "user_id" FROM "users" WHERE "user_id" = ? FOR UPDATE',
        values: [2],
      },
      {
        sql: 'SELECT "shift_id" FROM "shifts" WHERE "shift_id" = ? FOR UPDATE',
        values: [1],
      },
    ]);
    expect(mocks.tx.schedule.update.mock.calls.map((call) => call[0].data)).toEqual([
      { status: 'WAITLISTED' },
      { status: 'CONFIRMED' },
    ]);
  });

  it('returns only the submitted decisions from the apply mutation', async () => {
    const service = createSchedulePlanningService(mocks.prisma as never, { now: () => now });

    const result = await service.apply(1, [decision(2, { to: 'WAITLISTED' })], actor);

    expect(result.changes).toEqual([
      {
        volunteerId: 2,
        shiftId: 1,
        from: 'PENDING',
        to: 'WAITLISTED',
        reasonCode: 'FIRST_COME',
      },
    ]);
    expect(result.issues).toEqual([]);
    expect(result.metrics).toEqual({
      shiftsConsidered: 1,
      confirmed: 0,
      waitlisted: 1,
      undecided: 1,
      issues: 0,
    });
  });

  it('rejects a stale plan before writing any status', async () => {
    const service = createSchedulePlanningService(mocks.prisma as never, { now: () => now });

    await expect(
      service.apply(1, [decision(1, { from: 'WAITLISTED' })], actor),
    ).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT', reason: 'STALE_PLAN' },
    });
    expect(mocks.tx.schedule.update).not.toHaveBeenCalled();
  });
});
