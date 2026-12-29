import { randomBytes } from 'node:crypto';
import { AttendanceStatus, EventStatus, UserStatus, type Prisma, type Shift } from '@prisma/client';
import { overlaps, shiftStartInstant, shiftEndInstant } from '../src/modules/shifts/shifts.time.js';
import { QR_TOKEN_BYTES, QR_TOKEN_ENCODING } from '../src/modules/attendance/qr/qr.constants.js';
import { getQRTimeWindow } from '../src/modules/attendance/qr/qr.time.js';
import { demoMarker, pick, type DemoEventGroup } from './seed-events.js';
import type { DemoUser, DemoUsers } from './seed-users.js';
import type { QRDemoGroup } from './seed-qr.js';

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export async function seedDemoSchedules(
  tx: Prisma.TransactionClient,
  users: DemoUsers,
  ordinaryGroups: DemoEventGroup[],
  qrGroups: QRDemoGroup[],
  now: Date,
  linkCoordinators = true,
): Promise<void> {
  const groups = [...ordinaryGroups, ...qrGroups];
  const volunteerIds = users.volunteers.map((user) => user.id);
  const shiftIds = groups.flatMap(({ shifts }) => shifts.map((shift) => shift.id));

  const existing = await tx.schedule.findMany({
    where: {
      OR: [{ volunteerId: { in: volunteerIds } }, { shiftId: { in: shiftIds } }],
    },
    include: {
      shift: true,
      attendance: true,
    },
  });

  const known = new Set<string>();
  const activeTimes = new Map<number, Shift[]>();
  const activeCounts = new Map<number, number>();
  const totalCounts = new Map<number, number>();
  const experience = new Map<number, number[]>();
  const generatedQR = new Set<number>();

  function increment(map: Map<number, number>, id: number) {
    map.set(id, (map.get(id) ?? 0) + 1);
  }

  function remember(volunteerId: number, shift: Shift, assigned: boolean, present: boolean) {
    known.add(`${volunteerId}:${shift.id}`);
    increment(totalCounts, shift.id);

    if (assigned) {
      increment(activeCounts, shift.id);
      activeTimes.set(volunteerId, [...(activeTimes.get(volunteerId) ?? []), shift]);
    }

    if (present) {
      experience.set(volunteerId, [
        ...(experience.get(volunteerId) ?? []),
        shiftEndInstant(shift).getTime(),
      ]);
    }
  }

  for (const schedule of existing) {
    remember(
      schedule.volunteerId,
      schedule.shift,
      schedule.isAssigned,
      schedule.isAssigned &&
        schedule.attendance?.status === AttendanceStatus.PRESENT &&
        schedule.attendance.checkinTime !== null,
    );
  }

  const volunteerSkills = await tx.volunteerSkill.findMany({
    where: { volunteerId: { in: volunteerIds } },
  });

  const requiredSkills = await tx.shiftSkillRequired.findMany({
    where: { shiftId: { in: shiftIds } },
  });

  const skillsByVolunteer = new Map<number, Set<number>>();
  const skillsByShift = new Map<number, Set<number>>();

  for (const entry of volunteerSkills) {
    const skills = skillsByVolunteer.get(entry.volunteerId) ?? new Set<number>();
    skills.add(entry.skillId);
    skillsByVolunteer.set(entry.volunteerId, skills);
  }

  for (const entry of requiredSkills) {
    const skills = skillsByShift.get(entry.shiftId) ?? new Set<number>();
    skills.add(entry.skillId);
    skillsByShift.set(entry.shiftId, skills);
  }

  function eligible(volunteer: DemoUser, shift: Shift): boolean {
    if (
      volunteer.status !== UserStatus.ACTIVE ||
      !volunteer.isEmailVerified ||
      volunteer.isAvailable !== true
    ) {
      return false;
    }

    const ownedSkills = skillsByVolunteer.get(volunteer.id);

    if ([...(skillsByShift.get(shift.id) ?? [])].some((skillId) => !ownedSkills?.has(skillId))) {
      return false;
    }

    if (
      shift.expRequired &&
      !(experience.get(volunteer.id) ?? []).some((end) => end <= shiftStartInstant(shift).getTime())
    ) {
      return false;
    }

    return true;
  }

  async function assign(
    volunteer: DemoUser,
    shift: Shift,
    assigned = true,
    present = false,
  ): Promise<boolean> {
    const key = `${volunteer.id}:${shift.id}`;

    if (known.has(key)) return false;

    if (assigned) {
      if (!eligible(volunteer, shift)) return false;
      if ((activeCounts.get(shift.id) ?? 0) >= shift.quota) return false;

      if ((activeTimes.get(volunteer.id) ?? []).some((other) => overlaps(other, shift))) {
        return false;
      }
    }

    const window = getQRTimeWindow(shift);
    const createdAt = new Date(Math.min(now.getTime(), window.opensAt.getTime() - DAY_MS));

    await tx.schedule.create({
      data: {
        volunteerId: volunteer.id,
        shiftId: shift.id,
        isAssigned: assigned,
        notes: assigned ? null : 'Demo cancelled signup',
        createdAt,
        updatedAt: createdAt,
      },
    });

    let recorded = false;

    if (assigned && present && now >= window.opensAt) {
      const checkinTime = new Date(
        Math.min(now.getTime(), window.expiresAt.getTime() - 15 * MINUTE_MS),
      );

      if (checkinTime < window.opensAt || checkinTime >= window.expiresAt) {
        throw new Error(`Invalid fixture check-in time: ${shift.id}`);
      }

      if (shift.qrToken !== null) {
        if (shift.qrExpiresAt?.getTime() !== window.expiresAt.getTime()) {
          throw new Error(`Invalid fixture QR state: ${shift.id}`);
        }
      } else if (!generatedQR.has(shift.id)) {
        if (shift.qrExpiresAt !== null) {
          throw new Error(`Incomplete fixture QR state: ${shift.id}`);
        }

        await tx.shift.update({
          where: { id: shift.id },
          data: {
            qrToken: randomBytes(QR_TOKEN_BYTES).toString(QR_TOKEN_ENCODING),
            qrExpiresAt: window.expiresAt,
          },
        });

        generatedQR.add(shift.id);
      }

      await tx.attendance.create({
        data: {
          volunteerId: volunteer.id,
          shiftId: shift.id,
          status: AttendanceStatus.PRESENT,
          checkinTime,
        },
      });

      recorded = true;
    }

    remember(volunteer.id, shift, assigned, recorded);
    return true;
  }

  const pool = users.volunteers.slice(15);

  async function fill(shift: Shift, target: number, offset: number, historical: boolean) {
    for (let i = 0; i < pool.length; i++) {
      const count = totalCounts.get(shift.id) ?? 0;

      if (count >= target) break;

      await assign(pick(pool, offset + i), shift, true, historical && count % 2 === 0);
    }
  }

  const primaryQR = qrGroups.find(({ event }) =>
    event.description?.startsWith(demoMarker('QR-LIVE-1')),
  );

  const firstActive = primaryQR?.cases.find(({ kind }) => kind === 'ACTIVE')?.shift;

  const generateShifts = primaryQR?.cases.filter(({ kind }) => kind === 'GENERATE') ?? [];

  if (!firstActive || generateShifts.length < 2) {
    throw new Error('Missing primary QR fixtures');
  }

  const specificCases = [
    { index: 1, shift: firstActive, assigned: true, present: false },
    { index: 12, shift: firstActive, assigned: true, present: true },
    { index: 11, shift: firstActive, assigned: false, present: false },
    { index: 2, shift: pick(generateShifts, 0).shift, assigned: true, present: false },
    { index: 13, shift: pick(generateShifts, 1).shift, assigned: true, present: false },
  ];

  for (const fixture of specificCases) {
    const volunteer = pick(users.volunteers, fixture.index - 1);

    const created = await assign(volunteer, fixture.shift, fixture.assigned, fixture.present);

    if (!created && !known.has(`${volunteer.id}:${fixture.shift.id}`)) {
      console.warn(`Fixture unavailable: V${fixture.index}`);
    }
  }

  const secondaryQR = qrGroups.find(({ event }) =>
    event.description?.startsWith(demoMarker('QR-LIVE-2')),
  );

  const otherCoordinatorShift = secondaryQR?.cases.find(({ kind }) => kind === 'ACTIVE')?.shift;

  if (otherCoordinatorShift) {
    await assign(pick(users.volunteers, 13), otherCoordinatorShift);
  }

  const futureQR = qrGroups.find(({ event }) =>
    event.description?.startsWith(demoMarker('QR-FUTURE-3')),
  )?.shifts[0];

  if (futureQR) {
    await assign(pick(users.volunteers, 14), futureQR);
  }

  const qrCases = qrGroups
    .flatMap(({ cases }) => cases)
    .filter(({ kind }) => kind !== 'UNAVAILABLE');

  const orderedQR = [...qrCases].sort(
    (a, b) =>
      Number(b.kind === 'GENERATE' || b.kind === 'ACTIVE') -
      Number(a.kind === 'GENERATE' || a.kind === 'ACTIVE'),
  );

  for (const [index, fixture] of orderedQR.entries()) {
    await fill(
      fixture.shift,
      1,
      index * 3,
      fixture.kind === 'HISTORY' || fixture.kind === 'EXPIRED',
    );
  }

  for (const [index, fixture] of orderedQR.entries()) {
    const historical = fixture.kind === 'HISTORY' || fixture.kind === 'EXPIRED';

    await fill(fixture.shift, historical ? 4 : 3, index * 5, historical);
  }

  const ordinaryShifts = ordinaryGroups
    .filter(
      ({ event }) => event.status !== EventStatus.DRAFT && event.status !== EventStatus.CANCELLED,
    )
    .flatMap(({ shifts }) => shifts)
    .sort((a, b) => shiftStartInstant(a).getTime() - shiftStartInstant(b).getTime());

  for (const [index, shift] of ordinaryShifts.entries()) {
    const target = pick(
      [
        0,
        shift.quota,
        Math.max(0, shift.quota - 1),
        Math.min(3, shift.quota),
        Math.min(5, shift.quota),
      ],
      index,
    );

    await fill(shift, target, index * 7, shiftEndInstant(shift) <= now);
  }

  if (!linkCoordinators) return;

  const coordinatorIds = [...new Set(groups.map(({ event }) => event.coordinatorId))];

  const relationships = coordinatorIds.flatMap((coordinatorId, index) =>
    Array.from({ length: 20 }, (_, offset) => ({
      coordinatorId,
      volunteerId: pick(pool, index * 13 + offset).id,
    })),
  );

  const primaryCoordinator = pick(users.coordinators, 0);

  for (const index of [1, 3, 5, 6, 8, 10, 15]) {
    relationships.push({
      coordinatorId: primaryCoordinator.id,
      volunteerId: pick(users.volunteers, index - 1).id,
    });
  }

  await tx.coordinatorVolunteer.createMany({
    data: relationships,
    skipDuplicates: true,
  });
}
