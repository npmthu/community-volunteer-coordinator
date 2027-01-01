import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import { createWaitlistService } from './waitlist.service.js';
import type { createWaitlistRepository } from './waitlist.repository.js';

const volunteer = { currentUser: { userId: 9, role: 'VOLUNTEER' as const } };
const owner = { currentUser: { userId: 2, role: 'COORDINATOR' as const } };
const now = new Date('2027-01-05T01:00:00Z'); // 08:00 in Vietnam
const event = { id: 5, coordinatorId: 2, title: 'Drive', status: 'UPCOMING' };
const shift = {
  id: 7,
  eventId: 5,
  event,
  quota: 1,
  shiftName: 'Morning',
  shiftDate: toDbDate('2027-01-05'),
  startTime: toDbTime('09:00'),
  endTime: toDbTime('11:00'),
};
const inactive = {
  volunteerId: 9,
  shiftId: 7,
  shift,
  isAssigned: false,
  waitlistedAt: null,
  notes: null,
  createdAt: now,
  updatedAt: now,
};
const waiting = { ...inactive, waitlistedAt: new Date('2027-01-01') };
const assigned = { ...inactive, isAssigned: true };
const other = { ...shift, id: 8, eventId: 6 };

function setup() {
  const tx = {};
  const transaction = vi.fn((fn: (client: object) => Promise<unknown>) => fn(tx));
  const prisma = { $transaction: transaction } as unknown as PrismaClient;
  const repo = {
    lockUser: vi.fn(),
    lockShift: vi.fn(),
    lockEventShifts: vi.fn().mockResolvedValue([7, 8]),
    findUserStatusInTransaction: vi.fn().mockResolvedValue({ role: 'VOLUNTEER', status: 'ACTIVE' }),
    findShiftInTransaction: vi.fn().mockResolvedValue(shift),
    findEvent: vi.fn().mockResolvedValue(event),
    findEventCandidates: vi.fn().mockResolvedValue([shift]),
    findActiveForVolunteerOnDate: vi.fn().mockResolvedValue([]),
    findAssignedOnDates: vi.fn().mockResolvedValue([]),
    findSchedule: vi.fn().mockResolvedValue(waiting),
    countActive: vi.fn().mockResolvedValue(0),
    joinWaitlists: vi.fn().mockResolvedValue([waiting]),
    leaveWaitlists: vi.fn().mockResolvedValue([inactive]),
    promote: vi.fn().mockResolvedValue(assigned),
    clearOverlappingWaitlists: vi.fn(),
  };
  const service = createWaitlistService(
    prisma,
    repo as unknown as ReturnType<typeof createWaitlistRepository>,
    { now: () => now },
  );
  return { service, repo, transaction, tx };
}

const error = (code: string) => ({ extensions: { code } });
const conflict = (reason: string) => ({ extensions: { code: 'CONFLICT', reason } });

describe('waitlist access', () => {
  it.each([
    'joinShiftWaitlist',
    'leaveShiftWaitlist',
    'joinEventWaitlist',
    'leaveEventWaitlist',
  ] as const)('%s requires an active volunteer and a positive ID', async (method) => {
    const { service, repo, transaction } = setup();
    await expect(service[method](1, { currentUser: null })).rejects.toMatchObject(
      error('UNAUTHENTICATED'),
    );
    await expect(service[method](1, owner)).rejects.toMatchObject(error('FORBIDDEN'));
    await expect(service[method](0, volunteer)).rejects.toMatchObject(error('BAD_USER_INPUT'));
    expect(transaction).not.toHaveBeenCalled();
    repo.findUserStatusInTransaction.mockResolvedValue({ role: 'VOLUNTEER', status: 'INACTIVE' });
    await expect(service[method](1, volunteer)).rejects.toMatchObject(error('FORBIDDEN'));
    expect(repo.lockUser).toHaveBeenCalledBefore(repo.findUserStatusInTransaction);
    expect(repo.lockShift).not.toHaveBeenCalled();
    expect(repo.lockEventShifts).not.toHaveBeenCalled();
  });
});

describe('joining waitlists', () => {
  it.each(['DRAFT', 'CANCELLED', 'COMPLETED', null])(
    'hides missing or closed events (%s)',
    async (status) => {
      const { service, repo } = setup();
      repo.findEvent.mockResolvedValue(status ? { ...event, status } : null);
      await expect(service.joinEventWaitlist(5, volunteer)).rejects.toMatchObject(
        error('NOT_FOUND'),
      );
      expect(repo.findEventCandidates).not.toHaveBeenCalled();
      expect(repo.joinWaitlists).not.toHaveBeenCalled();
    },
  );

  it('skips shifts that started at or before the current Vietnam time', async () => {
    const { service, repo } = setup();
    repo.findEventCandidates.mockResolvedValue([
      { ...shift, startTime: toDbTime('08:00') },
      { ...other, startTime: toDbTime('07:00') },
    ]);
    await expect(service.joinEventWaitlist(5, volunteer)).resolves.toEqual([]);
    expect(repo.findAssignedOnDates).not.toHaveBeenCalled();
    expect(repo.joinWaitlists).not.toHaveBeenCalled();
  });

  it.each([null, { ...inactive, notes: 'Old cancellation' }])(
    'joins an open shift from %j without checking quota',
    async (row) => {
      const { service, repo, tx } = setup();
      repo.findSchedule.mockResolvedValue(row);
      repo.findShiftInTransaction.mockResolvedValue({
        ...shift,
        event: { ...event, status: 'IN_PROGRESS' },
      });
      await expect(service.joinShiftWaitlist(7, volunteer)).resolves.toMatchObject({
        state: 'WAITLISTED',
      });
      expect(repo.lockUser).toHaveBeenCalledWith(tx, 9);
      expect(repo.lockUser).toHaveBeenCalledBefore(repo.lockShift);
      expect(repo.lockShift).toHaveBeenCalledWith(tx, 7);
      expect(repo.lockShift).toHaveBeenCalledBefore(repo.findShiftInTransaction);
      expect(repo.joinWaitlists).toHaveBeenCalledWith(tx, 9, [7], now);
      expect(repo.countActive).not.toHaveBeenCalled();
    },
  );

  it('keeps the original waitlist position and rejects assigned volunteers', async () => {
    const { service, repo } = setup();
    await expect(service.joinShiftWaitlist(7, volunteer)).resolves.toMatchObject({
      state: 'WAITLISTED',
    });
    repo.findSchedule.mockResolvedValue(assigned);
    await expect(service.joinShiftWaitlist(7, volunteer)).rejects.toMatchObject(
      conflict('ALREADY_ASSIGNED'),
    );
    expect(repo.joinWaitlists).not.toHaveBeenCalled();
  });

  it('rejects a conflicting signup from another event', async () => {
    const { service, repo } = setup();
    repo.findSchedule.mockResolvedValue(null);
    repo.findActiveForVolunteerOnDate.mockResolvedValue([{ shift: other }]);
    await expect(service.joinShiftWaitlist(7, volunteer)).rejects.toMatchObject(
      conflict('TIME_OVERLAP'),
    );
    expect(repo.joinWaitlists).not.toHaveBeenCalled();
  });

  it('joins every eligible event shift, skipping started and conflicting shifts', async () => {
    const { service, repo, tx } = setup();
    repo.lockEventShifts.mockResolvedValue([7, 8, 9, 10]);
    repo.findEventCandidates.mockResolvedValue([
      shift,
      { ...shift, id: 8, startTime: toDbTime('08:00') },
      { ...shift, id: 9, startTime: toDbTime('11:00'), endTime: toDbTime('12:00') },
      { ...shift, id: 10, shiftDate: toDbDate('2027-01-06') },
    ]);
    repo.findAssignedOnDates.mockResolvedValue([{ shift: other }]);
    repo.joinWaitlists.mockResolvedValue([9, 10].map((shiftId) => ({ ...waiting, shiftId })));
    const results = await service.joinEventWaitlist(5, volunteer);
    expect(results.map((row) => row.shiftId)).toEqual([9, 10]);
    expect(repo.lockUser).toHaveBeenCalledBefore(repo.lockEventShifts);
    expect(repo.lockEventShifts).toHaveBeenCalledWith(tx, 5);
    expect(repo.findEventCandidates).toHaveBeenCalledWith(tx, 9, [7, 8, 9, 10]);
    expect(repo.joinWaitlists).toHaveBeenCalledWith(tx, 9, [9, 10], now);
    repo.findEventCandidates.mockResolvedValue([]);
    await expect(service.joinEventWaitlist(5, volunteer)).resolves.toEqual([]);
    expect(repo.joinWaitlists).toHaveBeenCalledOnce();
  });

  it('returns an empty list if all remaining candidates overlap', async () => {
    const { service, repo } = setup();
    repo.findEvent.mockResolvedValue({ ...event, status: 'IN_PROGRESS' });
    repo.findAssignedOnDates.mockResolvedValue([{ shift: other }]);
    await expect(service.joinEventWaitlist(5, volunteer)).resolves.toEqual([]);
    expect(repo.joinWaitlists).not.toHaveBeenCalled();
  });
});

describe('leaving waitlists', () => {
  it('leaves once and returns inactive or assigned rows unchanged', async () => {
    const { service, repo, tx } = setup();
    await expect(service.leaveShiftWaitlist(7, volunteer)).resolves.toMatchObject({
      state: 'INACTIVE',
    });
    expect(repo.lockUser).toHaveBeenCalledBefore(repo.lockShift);
    expect(repo.lockShift).toHaveBeenCalledBefore(repo.findSchedule);
    expect(repo.leaveWaitlists).toHaveBeenCalledWith(tx, 9, [7]);
    repo.findSchedule.mockResolvedValue(inactive);
    await expect(service.leaveShiftWaitlist(7, volunteer)).resolves.toMatchObject({
      state: 'INACTIVE',
    });
    repo.findSchedule.mockResolvedValue(assigned);
    await expect(service.leaveShiftWaitlist(7, volunteer)).resolves.toMatchObject({
      state: 'ASSIGNED',
    });
    expect(repo.leaveWaitlists).toHaveBeenCalledOnce();
  });

  it('leaves only changed rows even after event cancellation and allows empty repeats', async () => {
    const { service, repo, tx } = setup();
    repo.findEvent.mockResolvedValue({ ...event, status: 'CANCELLED' });
    await expect(service.leaveEventWaitlist(5, volunteer)).resolves.toMatchObject([
      { shiftId: 7, state: 'INACTIVE' },
    ]);
    expect(repo.lockUser).toHaveBeenCalledBefore(repo.lockEventShifts);
    expect(repo.lockEventShifts).toHaveBeenCalledWith(tx, 5);
    expect(repo.leaveWaitlists).toHaveBeenCalledWith(tx, 9, [7, 8]);
    repo.leaveWaitlists.mockResolvedValue([]);
    await expect(service.leaveEventWaitlist(5, volunteer)).resolves.toEqual([]);
  });

  it('does not fabricate a missing schedule or event', async () => {
    const { service, repo } = setup();
    repo.findSchedule.mockResolvedValue(null);
    repo.findEvent.mockResolvedValue(null);
    await expect(service.leaveShiftWaitlist(7, volunteer)).rejects.toMatchObject(
      error('NOT_FOUND'),
    );
    await expect(service.leaveEventWaitlist(5, volunteer)).rejects.toMatchObject(
      error('NOT_FOUND'),
    );
    expect(repo.leaveWaitlists).not.toHaveBeenCalled();
  });
});

describe('shift eligibility for both joining and promotion', () => {
  it.each(['DRAFT', 'COMPLETED', 'CANCELLED', null])(
    'rejects closed or missing shifts (%s)',
    async (status) => {
      const { service, repo } = setup();
      repo.findShiftInTransaction.mockResolvedValue(
        status ? { ...shift, event: { ...event, status } } : null,
      );
      await expect(service.joinShiftWaitlist(7, volunteer)).rejects.toMatchObject(
        error('NOT_FOUND'),
      );
      await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
        error('NOT_FOUND'),
      );
      expect(repo.findSchedule).not.toHaveBeenCalled();
    },
  );

  it.each(['08:00', '07:59'])('rejects started shifts (%s)', async (start) => {
    const { service, repo } = setup();
    repo.findShiftInTransaction.mockResolvedValue({ ...shift, startTime: toDbTime(start) });
    await expect(service.joinShiftWaitlist(7, volunteer)).rejects.toMatchObject(
      conflict('SHIFT_STARTED'),
    );
    await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
      conflict('SHIFT_STARTED'),
    );
    expect(repo.findSchedule).not.toHaveBeenCalled();
  });
});

describe('promotion', () => {
  it('requires a signed-in coordinator, valid IDs and ownership before reading membership', async () => {
    const { service, repo, transaction } = setup();
    await expect(service.promoteFromWaitlist(7, 9, { currentUser: null })).rejects.toMatchObject(
      error('UNAUTHENTICATED'),
    );
    await expect(service.promoteFromWaitlist(7, 9, volunteer)).rejects.toMatchObject(
      error('FORBIDDEN'),
    );
    await expect(service.promoteFromWaitlist(7, -1, owner)).rejects.toMatchObject(
      error('BAD_USER_INPUT'),
    );
    await expect(service.promoteFromWaitlist(0, 9, owner)).rejects.toMatchObject(
      error('BAD_USER_INPUT'),
    );
    expect(transaction).not.toHaveBeenCalled();
    repo.findShiftInTransaction.mockResolvedValue({
      ...shift,
      event: { ...event, coordinatorId: 3 },
    });
    await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
      error('FORBIDDEN'),
    );
    expect(repo.findSchedule).not.toHaveBeenCalled();
  });

  it.each([null, inactive, assigned, { ...waiting, isAssigned: true }])(
    'requires a waiting row (case %#)',
    async (row) => {
      const { service, repo } = setup();
      repo.findSchedule.mockResolvedValue(row);
      await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
        conflict('NOT_WAITLISTED'),
      );
      expect(repo.countActive).not.toHaveBeenCalled();
      expect(repo.promote).not.toHaveBeenCalled();
    },
  );

  it.each([
    null,
    { role: 'COORDINATOR', status: 'ACTIVE' },
    { role: 'VOLUNTEER', status: 'INACTIVE' },
  ])('rejects an invalid target (case %#)', async (user) => {
    const { service, repo } = setup();
    repo.findUserStatusInTransaction.mockResolvedValue(user);
    await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
      error('FORBIDDEN'),
    );
    expect(repo.promote).not.toHaveBeenCalled();
  });

  it('preserves membership on full or conflicting shifts', async () => {
    const { service, repo } = setup();
    repo.countActive.mockResolvedValueOnce(1);
    repo.findActiveForVolunteerOnDate.mockResolvedValue([{ shift: other }]);
    await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
      conflict('SHIFT_FULL'),
    );
    await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
      conflict('TIME_OVERLAP'),
    );
    expect(repo.promote).not.toHaveBeenCalled();
    expect(repo.clearOverlappingWaitlists).not.toHaveBeenCalled();
  });

  it('rejects a lost membership at write time without clearing other waitlists', async () => {
    const { service, repo } = setup();
    repo.promote.mockResolvedValue(undefined);
    await expect(service.promoteFromWaitlist(7, 9, owner)).rejects.toMatchObject(
      conflict('NOT_WAITLISTED'),
    );
    expect(repo.clearOverlappingWaitlists).not.toHaveBeenCalled();
  });

  it.each(['UPCOMING', 'IN_PROGRESS'])(
    'locks target then shift and clears overlaps atomically for %s',
    async (status) => {
      const { service, repo, transaction, tx } = setup();
      const target = { ...shift, event: { ...event, status } };
      repo.findShiftInTransaction.mockResolvedValue(target);
      repo.findActiveForVolunteerOnDate.mockResolvedValue([
        { shift: { ...other, startTime: shift.endTime, endTime: toDbTime('12:00') } },
      ]);
      await expect(service.promoteFromWaitlist(7, 9, owner)).resolves.toMatchObject({
        state: 'ASSIGNED',
        isAssigned: true,
      });
      expect(transaction).toHaveBeenCalledOnce();
      expect(repo.lockUser).toHaveBeenCalledWith(tx, 9);
      expect(repo.lockUser).toHaveBeenCalledBefore(repo.lockShift);
      expect(repo.lockShift).toHaveBeenCalledWith(tx, 7);
      expect(repo.lockShift).toHaveBeenCalledBefore(repo.findShiftInTransaction);
      expect(repo.findSchedule).toHaveBeenCalledWith(tx, 9, 7);
      expect(repo.countActive).toHaveBeenCalledWith(tx, 7);
      expect(repo.findActiveForVolunteerOnDate).toHaveBeenCalledWith(tx, 9, shift.shiftDate);
      expect(repo.promote).toHaveBeenCalledWith(tx, 9, 7);
      expect(repo.promote).toHaveBeenCalledBefore(repo.clearOverlappingWaitlists);
      expect(repo.clearOverlappingWaitlists).toHaveBeenCalledWith(tx, 9, target);
    },
  );
});
