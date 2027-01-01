import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '@prisma/client';
import { expect, it } from 'vitest';
import { toDbDate, toDbTime } from '../shifts/shifts.time.js';
import { createApplyService } from './apply.service.js';
import { createWaitlistRepository } from './waitlist.repository.js';
import { createWaitlistService } from './waitlist.service.js';

const url = process.env.TEST_DATABASE_URL?.trim();
const now = () => new Date('2030-03-10T00:00:00Z');

async function fixtures(db: PrismaClient) {
  const key = randomUUID();
  return db.$transaction(async (tx) => {
    const user = (name: string, role: 'COORDINATOR' | 'VOLUNTEER') =>
      tx.user.create({
        data: {
          role,
          fullName: name,
          email: `${name}-${key}@example.invalid`,
          password: randomUUID(),
        },
      });
    const owner = await user('owner', 'COORDINATOR');
    const target = await user('target', 'VOLUNTEER');
    const other = await user('other', 'VOLUNTEER');
    const day = toDbDate('2030-03-11');
    const event = await tx.event.create({
      data: {
        coordinator: { connect: { id: owner.id } },
        category: { create: { categoryName: key } },
        status: 'UPCOMING',
        title: key,
        location: 'Test',
        address: 'Test',
        startDate: day,
        endDate: day,
        shifts: {
          create: ['09:00', '11:00'].map((start, index) => ({
            shiftDate: day,
            shiftName: start,
            quota: 1,
            startTime: toDbTime(start),
            endTime: toDbTime(index ? '12:00' : '10:00'),
          })),
        },
      },
      include: { shifts: { orderBy: { startTime: 'asc' } } },
    });
    return { owner, target, other, event };
  });
}

// Both Prisma transactions must be open before either sends its first real FOR UPDATE.
function racingServices(db: PrismaClient) {
  const repository = createWaitlistRepository(db);
  let arrivals = 0;
  let release: () => void;
  const ready = new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Second transaction did not arrive')), 3000);
    release = () => {
      clearTimeout(timeout);
      resolve();
    };
  });
  const synchronized = {
    ...repository,
    async lockUser(tx: Prisma.TransactionClient, id: number) {
      if (++arrivals === 2) release();
      await ready;
      return repository.lockUser(tx, id);
    },
  };
  return {
    waitlist: createWaitlistService(db, synchronized, { now }),
    signup: createApplyService(db, synchronized, { now, cancelDeadlineHours: 0 }),
  };
}

it.skipIf(!url)(
  'serializes duplicate promotions and competition with signup for the last slot',
  async () => {
    if (!url) throw new Error('TEST_DATABASE_URL is required');
    const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
    try {
      const { owner, target, other, event } = await fixtures(db);
      try {
        const coordinator = { currentUser: { userId: owner.id, role: owner.role } };
        const candidate = { currentUser: { userId: target.id, role: target.role } };
        const competitor = { currentUser: { userId: other.id, role: other.role } };
        const setup = createWaitlistService(db, undefined, { now });
        const entries = await setup.joinEventWaitlist(event.id, candidate);
        expect(entries.map((row) => row.state)).toEqual(['WAITLISTED', 'WAITLISTED']);

        for (const [index, shift] of event.shifts.entries()) {
          const { waitlist, signup } = racingServices(db);
          const promote = () => waitlist.promoteFromWaitlist(shift.id, target.id, coordinator);
          const duplicate = index === 0;
          const results = await Promise.allSettled([
            promote(),
            duplicate ? promote() : signup.signUpForShift(shift.id, competitor),
          ]);
          const winners = results.filter((r) => r.status === 'fulfilled');
          const failures = results.filter((r) => r.status === 'rejected');
          expect(winners).toHaveLength(1);
          expect(winners[0].value.state).toBe('ASSIGNED');
          expect(failures).toHaveLength(1);
          expect(failures[0].reason).toMatchObject({
            extensions: { code: 'CONFLICT', reason: duplicate ? 'NOT_WAITLISTED' : 'SHIFT_FULL' },
          });
          const rows = await db.schedule.findMany({
            where: { shiftId: shift.id, isAssigned: true },
            select: { volunteerId: true, waitlistedAt: true },
          });
          expect(rows).toEqual([{ volunteerId: winners[0].value.volunteerId, waitlistedAt: null }]);
        }
      } finally {
        await db.$transaction([
          db.event.delete({ where: { id: event.id } }),
          db.eventCategory.delete({ where: { id: event.categoryId } }),
          db.user.deleteMany({ where: { id: { in: [owner.id, target.id, other.id] } } }),
        ]);
      }
    } finally {
      await db.$disconnect();
    }
  },
  30000,
);
