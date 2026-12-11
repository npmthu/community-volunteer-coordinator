import { EventStatus, ShiftStatus, UserRole } from '@prisma/client';
import { prisma } from '../src/lib/prisma.js';

async function main(): Promise<void> {
  const users = [
    { email: 'coordinator@example.com', name: 'Casey Coordinator', role: UserRole.COORDINATOR },
    { email: 'coordinator2@example.com', name: 'Morgan Coordinator', role: UserRole.COORDINATOR },
    { email: 'volunteer1@example.com', name: 'Avery Volunteer', role: UserRole.VOLUNTEER },
    { email: 'volunteer2@example.com', name: 'Jordan Volunteer', role: UserRole.VOLUNTEER },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name, role: user.role },
      create: user,
    });
  }

  const coordinator = await prisma.user.findUniqueOrThrow({
    where: { email: 'coordinator@example.com' },
  });
  const volunteer1 = await prisma.user.findUniqueOrThrow({
    where: { email: 'volunteer1@example.com' },
  });
  const volunteer2 = await prisma.user.findUniqueOrThrow({
    where: { email: 'volunteer2@example.com' },
  });

  const event = await prisma.event.upsert({
    where: { id: 'active-community-drive' },
    update: {
      title: 'Community Food Drive',
      description: 'Sort and distribute donated food.',
      status: EventStatus.ACTIVE,
      coordinatorId: coordinator.id,
      startDate: new Date('2026-12-12T00:00:00.000Z'),
      endDate: new Date('2026-12-20T00:00:00.000Z'),
    },
    create: {
      id: 'active-community-drive',
      title: 'Community Food Drive',
      description: 'Sort and distribute donated food.',
      status: EventStatus.ACTIVE,
      coordinatorId: coordinator.id,
      startDate: new Date('2026-12-12T00:00:00.000Z'),
      endDate: new Date('2026-12-20T00:00:00.000Z'),
    },
  });

  await prisma.event.upsert({
    where: { id: 'draft-community-drive' },
    update: {
      title: 'Draft Neighborhood Cleanup',
      status: EventStatus.DRAFT,
      coordinatorId: coordinator.id,
      startDate: new Date('2027-01-10T00:00:00.000Z'),
      endDate: new Date('2027-01-11T00:00:00.000Z'),
    },
    create: {
      id: 'draft-community-drive',
      title: 'Draft Neighborhood Cleanup',
      status: EventStatus.DRAFT,
      coordinatorId: coordinator.id,
      startDate: new Date('2027-01-10T00:00:00.000Z'),
      endDate: new Date('2027-01-11T00:00:00.000Z'),
    },
  });

  const shifts = [
    {
      id: 'shift-morning',
      eventId: event.id,
      name: 'Morning Sort',
      shiftDate: new Date('2026-12-12T00:00:00.000Z'),
      startTime: new Date('1970-01-01T08:00:00.000Z'),
      endTime: new Date('1970-01-01T11:00:00.000Z'),
      quota: 2,
      description: 'Sort and label donations.',
      expRequired: false,
      status: ShiftStatus.OPEN,
    },
    {
      id: 'shift-afternoon',
      eventId: event.id,
      name: 'Afternoon Distribution',
      shiftDate: new Date('2026-12-12T00:00:00.000Z'),
      startTime: new Date('1970-01-01T13:00:00.000Z'),
      endTime: new Date('1970-01-01T17:00:00.000Z'),
      quota: 8,
      description: 'Help families collect supplies.',
      expRequired: true,
      status: ShiftStatus.OPEN,
    },
    {
      id: 'shift-evening',
      eventId: event.id,
      name: 'Evening Cleanup',
      shiftDate: new Date('2026-12-13T00:00:00.000Z'),
      startTime: new Date('1970-01-01T17:00:00.000Z'),
      endTime: new Date('1970-01-01T20:00:00.000Z'),
      quota: 4,
      description: 'Pack remaining donations.',
      expRequired: false,
      status: ShiftStatus.CLOSED,
    },
    {
      id: 'shift-cancelled',
      eventId: event.id,
      name: 'Cancelled Shift',
      shiftDate: new Date('2026-12-14T00:00:00.000Z'),
      startTime: new Date('1970-01-01T09:00:00.000Z'),
      endTime: new Date('1970-01-01T12:00:00.000Z'),
      quota: 3,
      description: 'Terminal cancelled shift.',
      expRequired: false,
      status: ShiftStatus.CANCELLED,
    },
  ];

  for (const shift of shifts) {
    await prisma.shift.upsert({
      where: { id: shift.id },
      update: shift,
      create: shift,
    });
  }

  await prisma.schedule.upsert({
    where: { volunteerId_shiftId: { volunteerId: volunteer1.id, shiftId: 'shift-morning' } },
    update: { isAssigned: true },
    create: { volunteerId: volunteer1.id, shiftId: 'shift-morning', isAssigned: true },
  });
  await prisma.schedule.upsert({
    where: { volunteerId_shiftId: { volunteerId: volunteer2.id, shiftId: 'shift-morning' } },
    update: { isAssigned: false },
    create: { volunteerId: volunteer2.id, shiftId: 'shift-morning', isAssigned: false },
  });
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
