import { randomBytes } from 'node:crypto';
import { EventStatus, UserRole, UserStatus, type Prisma, type Shift } from '@prisma/client';
import { toDbDate, toDbTime } from '../src/modules/shifts/shifts.time.js';
import {
  QR_TOKEN_BYTES,
  QR_TOKEN_ENCODING,
  QR_VALIDITY_DURATION_MINUTES,
} from '../src/modules/attendance/qr/qr.constants.js';
import { getQRTimeWindow } from '../src/modules/attendance/qr/qr.time.js';
import {
  addDays,
  pick,
  todayInVietnam,
  ensureDemoEvent,
  ensureDemoShift,
  type DemoEventGroup,
} from './seed-events.js';
import type { DemoUsers } from './seed-users.js';

const MINUTE_MS = 60_000;
const VIETNAM_OFFSET_MS = 7 * 60 * MINUTE_MS;

export type QRFixtureKind =
  'FUTURE' | 'GENERATE' | 'ACTIVE' | 'EXPIRED' | 'HISTORY' | 'UNAVAILABLE';

export interface QRFixture {
  shift: Shift;
  kind: QRFixtureKind;
}

export interface QRDemoGroup extends DemoEventGroup {
  cases: QRFixture[];
}

const fixtureNames: Record<QRFixtureKind, string> = {
  FUTURE: 'QR Window Not Open',
  GENERATE: 'Generate QR',
  ACTIVE: 'Active QR Check-in',
  EXPIRED: 'Expired QR',
  HISTORY: 'Attendance History',
  UNAVAILABLE: 'QR Unavailable',
};

function repeat(kind: QRFixtureKind, count: number): QRFixtureKind[] {
  return Array<QRFixtureKind>(count).fill(kind);
}

function createShiftTime(now: Date, kind: QRFixtureKind, index: number, status: EventStatus) {
  const qrWindow = QR_VALIDITY_DURATION_MINUTES;

  const offset =
    kind === 'GENERATE' || kind === 'ACTIVE'
      ? Math.floor(qrWindow * 0.65) + (index % 5)
      : kind === 'EXPIRED'
        ? -20
        : kind === 'HISTORY' || status === EventStatus.COMPLETED
          ? -1440 - index * 120
          : 2880 + index * 120;

  let localStart = new Date(
    Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS + offset * MINUTE_MS + VIETNAM_OFFSET_MS,
  );

  if (localStart.getUTCHours() === 23 && localStart.getUTCMinutes() === 59) {
    localStart = new Date(localStart.getTime() + MINUTE_MS);
  }

  const startMinute = localStart.getUTCHours() * 60 + localStart.getUTCMinutes();

  const endMinute = Math.min(startMinute + 90, 1439);

  const localEnd = new Date(localStart.getTime() + (endMinute - startMinute) * MINUTE_MS);

  return {
    shiftDate: toDbDate(localStart.toISOString().slice(0, 10)),
    startTime: toDbTime(localStart.toISOString().slice(11, 16)),
    endTime: toDbTime(localEnd.toISOString().slice(11, 16)),
  };
}

export async function seedDemoQR(
  tx: Prisma.TransactionClient,
  users: DemoUsers,
  now: Date,
): Promise<QRDemoGroup[]> {
  const groups: QRDemoGroup[] = [];
  const liveCoordinatorIds = new Set<number>();
  const today = todayInVietnam(now);

  const categoryId = pick([...users.categoryIds.values()], 0);

  async function createGroup(
    key: string,
    coordinatorId: number,
    status: EventStatus,
    kinds: QRFixtureKind[],
  ) {
    const times = kinds.map((kind, index) => createShiftTime(now, kind, index, status));

    const dates = times.map((time) => time.shiftDate.getTime());

    if (status === EventStatus.IN_PROGRESS) {
      dates.push(addDays(today, -1).getTime(), addDays(today, 1).getTime());
    }

    const event = await ensureDemoEvent(tx, `QR-${key}`, {
      coordinatorId,
      categoryId,
      title: `QR Testing - ${key}`,
      description: 'QR and attendance testing fixtures.',
      location: 'HCMC',
      address: 'Demo volunteer training center, HCMC',
      startDate: new Date(Math.min(...dates)),
      endDate: new Date(Math.max(...dates)),
      status,
    });

    const cases: QRFixture[] = [];

    for (let i = 0; i < kinds.length; i++) {
      const kind = pick(kinds, i);
      const time = pick(times, i);

      const hasQR = kind === 'ACTIVE' || kind === 'EXPIRED' || kind === 'HISTORY';

      const shift = await ensureDemoShift(tx, `QR-${key}-S${i + 1}`, {
        eventId: event.id,
        shiftName: `${fixtureNames[kind]} ${i + 1}`,
        ...time,
        quota: 8,
        description: `QR fixture: ${kind}`,
        expRequired: false,
        qrToken: hasQR ? randomBytes(QR_TOKEN_BYTES).toString(QR_TOKEN_ENCODING) : null,
        qrExpiresAt: hasQR ? getQRTimeWindow(time).expiresAt : null,
      });

      cases.push({ shift, kind });
    }

    groups.push({
      event,
      shifts: cases.map(({ shift }) => shift),
      cases,
    });

    if (status === EventStatus.IN_PROGRESS) {
      liveCoordinatorIds.add(coordinatorId);
    }
  }

  for (let i = 0; i < 3; i++) {
    await createGroup(
      `FUTURE-${i + 1}`,
      pick(users.coordinators, i + 3).id,
      EventStatus.UPCOMING,
      repeat('FUTURE', i < 2 ? 2 : 1),
    );
  }

  for (let i = 0; i < 3; i++) {
    await createGroup(`LIVE-${i + 1}`, pick(users.coordinators, i).id, EventStatus.IN_PROGRESS, [
      ...repeat('GENERATE', i === 0 ? 4 : 3),
      ...repeat('ACTIVE', i < 2 ? 3 : 2),
      ...repeat('EXPIRED', i < 2 ? 2 : 1),
      ...repeat('HISTORY', 2),
    ]);
  }

  await createGroup('DRAFT-1', pick(users.coordinators, 0).id, EventStatus.DRAFT, ['UNAVAILABLE']);

  await createGroup('DRAFT-2', pick(users.coordinators, 1).id, EventStatus.DRAFT, ['UNAVAILABLE']);

  await createGroup(
    'CANCELLED',
    pick(users.coordinators, 2).id,
    EventStatus.CANCELLED,
    repeat('UNAVAILABLE', 2),
  );

  await createGroup(
    'COMPLETED',
    pick(users.coordinators, 3).id,
    EventStatus.COMPLETED,
    repeat('UNAVAILABLE', 2),
  );

  const remainingCoordinators = await tx.user.findMany({
    where: {
      role: UserRole.COORDINATOR,
      status: UserStatus.ACTIVE,
      isEmailVerified: true,
      id: { notIn: [...liveCoordinatorIds] },
    },
    select: { id: true },
    orderBy: { id: 'asc' },
  });

  for (const coordinator of remainingCoordinators) {
    await createGroup(`MEMBER-${coordinator.id}`, coordinator.id, EventStatus.IN_PROGRESS, [
      'GENERATE',
      'ACTIVE',
      'EXPIRED',
      'HISTORY',
      'FUTURE',
    ]);
  }

  return groups;
}
