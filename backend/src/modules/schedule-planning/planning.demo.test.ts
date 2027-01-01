import type {
  Attendance,
  Event,
  PrismaClient,
  Schedule,
  Shift,
  ShiftSkillRequired,
  User,
  VolunteerSkill,
} from '@prisma/client';
import { expect, it, vi } from 'vitest';
import { seedDemoPlanning } from '../../../prisma/seed-planning.js';
import type { DemoUsers } from '../../../prisma/seed-users.js';
import { createWaitlistService } from '../schedules/waitlist.service.js';
import { createSchedulePlanningService } from './schedule-planning.service.js';

vi.mock('bcryptjs', () => ({ default: { hash: vi.fn().mockResolvedValue('fake') } }));

const now = () => new Date('2027-01-01T18:30:00Z');
const owner = { userId: 42, role: 'COORDINATOR' } as const;

function createTable<T extends { id: number }>() {
  const rows: T[] = [];
  return {
    rows,
    findMany: () => [],
    create: ({ data }: { data: T }) => {
      const row = { expRequired: false, ...data, id: rows.length + 1 };
      rows.push(row);
      return row;
    },
    findUnique: ({ where }: { where: { id: number } }) => rows.find((r) => r.id === where.id),
  };
}
function batch<T>() {
  const rows: T[] = [];
  return { rows, createMany: ({ data }: { data: T[] }) => rows.push(...data) };
}

it('fills the demo by promoting the displayed suggestions one at a time', async () => {
  const event = createTable<Event>(),
    shift = createTable<Shift>(),
    user = createTable<User>();
  const schedule = batch<Schedule>(),
    attendance = batch<Attendance>();
  const volunteerSkill = batch<VolunteerSkill>(),
    shiftSkillRequired = batch<ShiftSkillRequired>();
  const skills = new Map([
    ['Leadership', 1],
    ['Teaching', 2],
  ]);
  const users = {
    coordinators: [{ id: 42 }],
    categoryIds: new Map([['Education', 1]]),
    skillIds: skills,
  } as unknown as DemoUsers;
  const seed = { event, shift, user, schedule, attendance, volunteerSkill, shiftSkillRequired };
  await seedDemoPlanning(seed as unknown as PrismaClient, users, now());
  const upcoming = event.rows.find((e) => e.status === 'UPCOMING')!;
  const shifts = shift.rows.filter((s) => s.eventId === upcoming.id);
  const current = schedule.rows.filter((row) => shifts.some((s) => s.id === row.shiftId));
  const waiting = () => current.filter((r) => r.waitlistedAt);
  expect(waiting()).toHaveLength(6);
  expect(current.filter((r) => r.isAssigned)).toHaveLength(1);
  expect(attendance.rows.filter((a) => a.status === 'PRESENT')).toHaveLength(2);
  const related = (row: Schedule) => ({ ...row, shift: shifts.find((s) => s.id === row.shiftId)! });
  const record = (key: { volunteerId: number; shiftId: number }) =>
    current.find((r) => r.volunteerId === key.volunteerId && r.shiftId === key.shiftId)!;
  // Simulate Prisma projections in memory, leaving planning, promotion and overlap logic intact.
  const tx = {
    $queryRaw: vi.fn(),
    user: {
      ...user,
      findMany: () =>
        user.rows.map((u) => ({
          ...u,
          volunteerSkills: volunteerSkill.rows.filter((s) => s.volunteerId === u.id),
          _count: {
            schedules: attendance.rows.filter(
              (a) => a.volunteerId === u.id && a.status === 'PRESENT',
            ).length,
          },
          schedules: current.filter((r) => r.volunteerId === u.id).map(related),
        })),
    },
    event,
    shift: {
      findMany: () =>
        shifts.map((s) => ({
          ...s,
          shiftSkills: shiftSkillRequired.rows
            .filter((item) => item.shiftId === s.id)
            .map(({ skillId }) => ({
              skill: { id: skillId, skillName: [...skills.keys()][skillId - 1] },
            })),
        })),
      findUnique: (args: Parameters<typeof shift.findUnique>[0]) => ({
        ...shift.findUnique(args),
        event: upcoming,
      }),
    },
    schedule: {
      findUnique: ({ where }: { where: { volunteerId_shiftId: Schedule } }) =>
        record(where.volunteerId_shiftId),
      count: ({ where }: { where: Schedule }) =>
        current.filter((r) => r.shiftId === where.shiftId && r.isAssigned).length,
      findMany: ({ where }: { where: Schedule }) =>
        current
          .filter(
            (r) =>
              r.volunteerId === where.volunteerId &&
              (where.isAssigned ? r.isAssigned : !!r.waitlistedAt),
          )
          .map(related),
      updateManyAndReturn: ({ where, data }: { where: Schedule; data: Partial<Schedule> }) => {
        const row = Object.assign(record(where), data, { createdAt: now(), updatedAt: now() });
        return [related(row)];
      },
      updateMany: ({ where }: { where: { volunteerId: number; shiftId: { in: number[] } } }) => {
        for (const id of where.shiftId.in)
          record({ shiftId: id, volunteerId: where.volunteerId }).waitlistedAt = null;
      },
    },
  };
  const prisma = {
    ...tx,
    $transaction: (run: (input: typeof tx) => unknown) => run(tx),
  } as unknown as PrismaClient;
  const preview = () => createSchedulePlanningService(prisma, now).plan(upcoming.id, owner);
  const service = createWaitlistService(prisma, undefined, { now });
  const initial = await preview();
  expect(initial.metrics).toMatchObject({ openIssues: 5, openSlots: 3, suggestions: 3 });
  expect(initial.shifts.map((row) => row.suggestions.map((s) => s.volunteerName))).toEqual([
    ['Le Ha'],
    ['Nguyen Lan', 'Tran Son'],
  ]);
  expect(initial.shifts[1].issues.map((issue) => issue.type)).toEqual([
    'SHORT_STAFF',
    'SKILL_GAP',
    'SKILL_GAP',
    'NO_EXPERIENCE',
  ]);
  for (const remaining of [4, 1, 0]) {
    const plan = await preview();
    const row = plan.shifts.find((s) => s.suggestions.length)!;
    await service.promoteFromWaitlist(row.shiftId, row.suggestions[0].volunteerId, {
      currentUser: owner,
    });
    expect((await preview()).metrics.openIssues).toBe(remaining);
  }
  expect(waiting()).toHaveLength(0);
  expect((await preview()).metrics).toMatchObject({ openSlots: 0, suggestions: 0, assigned: 4 });
});
