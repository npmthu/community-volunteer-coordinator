import {
  EventStatus,
  UserRole,
  UserStatus,
  type Event,
  type Shift,
  type Prisma,
} from '@prisma/client';
import { toDbDate, toDbTime } from '../src/modules/shifts/shifts.time.js';
import type { DemoUsers } from './seed-users.js';

export const DEMO_MARKER_PREFIX = '[seed:CVC-DEMO:v2:';

const locations = [
  'Thu Duc',
  'District 1',
  'District 3',
  'District 7',
  'Binh Thanh',
  'Tan Binh',
  'Go Vap',
  'Phu Nhuan',
];

const eventTitles = [
  'Community Clean-up',
  'Free English Class',
  'Community Health Support',
  'Neighborhood Assistance',
  'Charity Food Distribution',
  'Disaster Relief Support',
  'Green Weekend',
  'Children Reading Program',
  'Community Wellness Day',
  'Senior Citizen Support',
  'Food Donation Campaign',
  'Emergency Supply Collection',
];

const shiftNames = ['Morning Preparation', 'Community Activities', 'Afternoon Support'];

export interface DemoEventGroup {
  event: Event;
  shifts: Shift[];
}

export function pick<T>(items: readonly T[], index: number): T {
  const value = items[index % items.length];

  if (value === undefined) {
    throw new Error('Missing demo fixture value');
  }

  return value;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

export function todayInVietnam(now: Date): Date {
  return toDbDate(new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10));
}

export function demoMarker(key: string): string {
  return `${DEMO_MARKER_PREFIX}${key}]`;
}

export async function ensureDemoEvent(
  tx: Prisma.TransactionClient,
  key: string,
  data: Prisma.EventUncheckedCreateInput,
): Promise<Event> {
  const marker = demoMarker(key);

  const existing = await tx.event.findMany({
    where: {
      description: { startsWith: marker },
    },
    take: 2,
  });

  if (existing.length > 1) {
    throw new Error(`Duplicate event fixture: ${key}`);
  }

  if (existing[0]) {
    if (existing[0].coordinatorId !== data.coordinatorId) {
      throw new Error(`Unexpected event owner: ${key}`);
    }

    return existing[0];
  }

  return tx.event.create({
    data: {
      ...data,
      description: `${marker} ${data.description ?? ''}`.trim(),
    },
  });
}

export async function ensureDemoShift(
  tx: Prisma.TransactionClient,
  key: string,
  data: Prisma.ShiftUncheckedCreateInput,
  requiredSkillIds: number[] = [],
): Promise<Shift> {
  const marker = demoMarker(key);

  const existing = await tx.shift.findMany({
    where: {
      eventId: data.eventId,
      description: { startsWith: marker },
    },
    take: 2,
  });

  if (existing.length > 1) {
    throw new Error(`Duplicate shift fixture: ${key}`);
  }

  if (existing[0]) return existing[0];

  const shift = await tx.shift.create({
    data: {
      ...data,
      description: `${marker} ${data.description ?? ''}`.trim(),
    },
  });

  if (requiredSkillIds.length > 0) {
    await tx.shiftSkillRequired.createMany({
      data: requiredSkillIds.map((skillId) => ({
        shiftId: shift.id,
        skillId,
      })),
      skipDuplicates: true,
    });
  }

  return shift;
}

function eventDates(today: Date, status: EventStatus, index: number) {
  const startOffset =
    status === EventStatus.COMPLETED
      ? -5 - index
      : status === EventStatus.IN_PROGRESS
        ? -1
        : 3 + index;

  const startDate = addDays(today, startOffset);

  return {
    startDate,
    endDate: addDays(startDate, 2),
  };
}

export async function seedDemoEvents(
  tx: Prisma.TransactionClient,
  users: DemoUsers,
  now: Date,
): Promise<DemoEventGroup[]> {
  const today = todayInVietnam(now);
  const categoryIds = [...users.categoryIds.values()];
  const skillIds = [...users.skillIds.values()];

  const statuses = [
    ...Array<EventStatus>(6).fill(EventStatus.DRAFT),
    ...Array<EventStatus>(12).fill(EventStatus.UPCOMING),
    ...Array<EventStatus>(9).fill(EventStatus.IN_PROGRESS),
    ...Array<EventStatus>(9).fill(EventStatus.COMPLETED),
    ...Array<EventStatus>(4).fill(EventStatus.CANCELLED),
  ];

  const demoCoordinatorIds = users.coordinators.map((user) => {
    if (user.status !== UserStatus.ACTIVE || !user.isEmailVerified) {
      throw new Error(`Demo coordinator unavailable: ${user.email}`);
    }

    return user.id;
  });

  const groups: DemoEventGroup[] = [];

  async function createGroup(
    key: string,
    coordinatorId: number,
    status: EventStatus,
    index: number,
    shiftCount: number,
  ) {
    const location = pick(locations, index);

    const event = await ensureDemoEvent(tx, key, {
      coordinatorId,
      categoryId: pick(categoryIds, index),
      title: `${pick(eventTitles, index)} - Demo ${key}`,
      description: 'Community volunteering activity.',
      location,
      address: `Demo community center, ${location}, HCMC`,
      ...eventDates(today, status, index),
      status,
    });

    const shifts: Shift[] = [];

    for (let j = 0; j < shiftCount; j++) {
      const requiredSkills =
        j === 0
          ? []
          : j === 1
            ? [pick(skillIds, index)]
            : [pick(skillIds, index), pick(skillIds, index + 1)];

      const shift = await ensureDemoShift(
        tx,
        `${key}-S${j + 1}`,
        {
          eventId: event.id,
          shiftName: pick(shiftNames, j),
          shiftDate: addDays(event.startDate, j),
          startTime: toDbTime(pick(['08:00', '10:00', '13:00'], j)),
          endTime: toDbTime(pick(['11:00', '12:00', '16:00'], j)),
          quota: pick([4, 6, 8, 10, 12], index + j),
          description: 'Demo volunteer working shift.',
          expRequired: j === 2,
          qrToken: null,
          qrExpiresAt: null,
        },
        requiredSkills,
      );

      shifts.push(shift);
    }

    groups.push({ event, shifts });
  }

  for (let i = 0; i < statuses.length; i++) {
    await createGroup(
      `E${i + 1}`,
      pick(demoCoordinatorIds, i),
      pick(statuses, i),
      i,
      i < 30 ? 3 : 2,
    );
  }

  const existingCoordinators = await tx.user.findMany({
    where: {
      role: UserRole.COORDINATOR,
      status: UserStatus.ACTIVE,
      isEmailVerified: true,
      id: { notIn: demoCoordinatorIds },
    },
    select: { id: true },
    orderBy: { id: 'asc' },
  });

  const memberStatuses = [
    EventStatus.DRAFT,
    EventStatus.UPCOMING,
    EventStatus.IN_PROGRESS,
    EventStatus.COMPLETED,
    EventStatus.CANCELLED,
  ];

  for (const coordinator of existingCoordinators) {
    for (let i = 0; i < memberStatuses.length; i++) {
      await createGroup(
        `MEMBER-${coordinator.id}-${i + 1}`,
        coordinator.id,
        pick(memberStatuses, i),
        i,
        2,
      );
    }
  }

  return groups;
}
