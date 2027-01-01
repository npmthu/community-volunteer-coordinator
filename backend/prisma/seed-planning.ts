import { randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { QR_TOKEN_BYTES, QR_TOKEN_ENCODING } from '../src/modules/attendance/qr/qr.constants.js';
import { getQRTimeWindow } from '../src/modules/attendance/qr/qr.time.js';
import { toDbTime } from '../src/modules/shifts/shifts.time.js';
import { addDays, ensureDemoEvent, ensureDemoShift, todayInVietnam } from './seed-events.js';
import { ensurePlanningVolunteers, type DemoUsers } from './seed-users.js';

export const PLANNING_KEY = 'WAITLIST';

export async function seedDemoPlanning(tx: Prisma.TransactionClient, users: DemoUsers, now: Date) {
  const [skilled, experienced, newcomer, assigned] = await ensurePlanningVolunteers(tx);
  const categoryId = users.categoryIds.get('Education');
  const required = ['Leadership', 'Teaching'].map((name) => {
    const id = users.skillIds.get(name);
    if (!id) throw new Error(`Missing demo skill: ${name}`);
    return id;
  });
  if (!categoryId) throw new Error('Missing Education category');
  await tx.volunteerSkill.createMany({
    data: required.map((skillId) => ({ volunteerId: skilled.id, skillId })),
    skipDuplicates: true,
  });
  const common = {
    coordinatorId: users.coordinators[0].id,
    categoryId,
    location: 'Thu Duc',
    address: 'Community learning centre',
  };
  const today = todayInVietnam(now);
  const past = addDays(today, -7);
  const history = await ensureDemoEvent(tx, 'TRAINING', {
    ...common,
    title: 'Volunteer orientation',
    status: 'COMPLETED',
    startDate: past,
    endDate: past,
  });
  const trainingTime = {
    shiftDate: history.startDate,
    startTime: toDbTime('09:00'),
    endTime: toDbTime('10:00'),
  };
  const window = getQRTimeWindow(trainingTime);
  const training = await ensureDemoShift(tx, 'TRAINING-1', {
    ...trainingTime,
    eventId: history.id,
    shiftName: 'Orientation',
    quota: 2,
    qrToken: randomBytes(QR_TOKEN_BYTES).toString(QR_TOKEN_ENCODING),
    qrExpiresAt: window.expiresAt,
  });
  const trainees = [skilled, experienced].map((person) => ({
    volunteerId: person.id,
    shiftId: training.id,
  }));
  await tx.schedule.createMany({
    data: trainees.map((row) => ({ ...row, isAssigned: true })),
    skipDuplicates: true,
  });
  await tx.attendance.createMany({
    data: trainees.map((row) => ({
      ...row,
      status: 'PRESENT' as const,
      checkinTime: window.opensAt,
    })),
    skipDuplicates: true,
  });

  const day = addDays(today, 14);
  const event = await ensureDemoEvent(tx, PLANNING_KEY, {
    ...common,
    title: 'Community tutoring day',
    status: 'UPCOMING',
    startDate: day,
    endDate: day,
  });
  const slot = {
    eventId: event.id,
    shiftDate: event.startDate,
    startTime: toDbTime('09:00'),
    endTime: toDbTime('11:00'),
  };
  const workshop = await ensureDemoShift(
    tx,
    'WAITLIST-WORKSHOP',
    {
      ...slot,
      shiftName: 'Teaching workshop',
      quota: 3,
      expRequired: true,
    },
    required,
  );
  const welcome = await ensureDemoShift(tx, 'WAITLIST-WELCOME', {
    ...slot,
    shiftName: 'Welcome desk',
    quota: 1,
  });
  // The empty desk takes the earliest applicant. The workshop then needs both skills.
  const queue = [newcomer, experienced, skilled];
  await tx.schedule.createMany({
    data: [
      { volunteerId: assigned.id, shiftId: workshop.id, isAssigned: true },
      ...[welcome, workshop].flatMap((shift) =>
        queue.map((person, index) => ({
          volunteerId: person.id,
          shiftId: shift.id,
          isAssigned: false,
          waitlistedAt: new Date(now.getTime() - (queue.length - index) * 60_000),
        })),
      ),
    ],
    skipDuplicates: true,
  });
}
