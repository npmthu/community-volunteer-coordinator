import { EventStatus, UserRole, type Prisma, type PrismaClient } from '@prisma/client';

import { vi } from 'vitest';

import { toDbDate, toDbTime } from '../../shifts/shifts.time.js';

import { createQRGenerationService } from './qr-generation.service.js';

import type { QRRepository, QRShiftRecord } from './qr.repository.js';

import type { QRServiceContext } from './qr.validation.js';

export const TEST_IDS = {
  shift: 1,
  event: 2,
  coordinator: 3,
  otherCoordinator: 4,
  volunteer: 5,
} as const;

export const TEST_TIME = {
  beforeOpen: '2026-12-19T23:59:59.999Z',
  opensAt: '2026-12-20T00:00:00.000Z',
  active: '2026-12-20T00:30:00.000Z',
  beforeExpiry: '2026-12-20T00:59:59.999Z',
  expiresAt: '2026-12-20T01:00:00.000Z',
  afterExpiry: '2026-12-20T01:00:00.001Z',
} as const;

export const TEST_TOKEN = 'existing-test-qr-token';

export const ownerContext: QRServiceContext = {
  currentUser: {
    userId: TEST_IDS.coordinator,
    role: UserRole.COORDINATOR,
  },
};

export const nonOwnerContext: QRServiceContext = {
  currentUser: {
    userId: TEST_IDS.otherCoordinator,
    role: UserRole.COORDINATOR,
  },
};

export const volunteerContext: QRServiceContext = {
  currentUser: {
    userId: TEST_IDS.volunteer,
    role: UserRole.VOLUNTEER,
  },
};

export const anonymousContext: QRServiceContext = {
  currentUser: null,
};

export function createShiftRecord(overrides: Partial<QRShiftRecord> = {}): QRShiftRecord {
  return {
    id: TEST_IDS.shift,
    eventId: TEST_IDS.event,
    shiftName: 'Morning Shift',
    shiftDate: toDbDate('2026-12-20'),
    startTime: toDbTime('08:00'),
    endTime: toDbTime('11:00'),
    qrToken: null,
    qrExpiresAt: null,
    event: {
      id: TEST_IDS.event,
      coordinatorId: TEST_IDS.coordinator,
      title: 'Community Cleanup',
      status: EventStatus.UPCOMING,
      location: 'Ho Chi Minh City',
      address: 'Test Address',
    },
    ...overrides,
  };
}

export function createExistingQRShift(): QRShiftRecord {
  return createShiftRecord({
    qrToken: TEST_TOKEN,
    qrExpiresAt: new Date(TEST_TIME.expiresAt),
  });
}

export function setup(
  shift: QRShiftRecord | null = createShiftRecord(),
  now: Date = new Date(TEST_TIME.active),
) {
  const prisma = {} as PrismaClient;
  const tx = {} as Prisma.TransactionClient;

  const repository = {
    findShift: vi.fn().mockResolvedValue(shift),
    lockEvent: vi.fn().mockResolvedValue([]),
    lockShift: vi.fn().mockResolvedValue([]),
    saveQR: vi.fn().mockResolvedValue({ count: 1 }),
    withTransaction: vi.fn(
      async (operation: (client: Prisma.TransactionClient) => Promise<unknown>) => operation(tx),
    ),
  };

  const clock = vi.fn(() => new Date(now.getTime()));

  const service = createQRGenerationService(prisma, repository as unknown as QRRepository, clock);

  return {
    service,
    repository,
    clock,
    tx,
  };
}
