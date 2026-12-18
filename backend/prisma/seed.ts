import 'dotenv/config';
import {
  AttendanceStatus,
  ApplicationMode,
  EventStatus,
  ScheduleStatus,
  UserRole,
  UserStatus,
  UserGender,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

// Development/testing fixtures only. Never run against production.
const categories = [
  'Environment',
  'Education',
  'Healthcare',
  'Community Support',
  'Charity',
  'Disaster Relief',
] as const;

const skills = [
  'Communication',
  'Teamwork',
  'Leadership',
  'First Aid',
  'Event Management',
  'Teaching',
  'Photography',
  'Logistics',
  'Fundraising',
  'Computer Skills',
] as const;

// The keys (CO1, V1, E1, S1...) are local aliases, not database IDs.
const volunteers = [
  ['V1', 'Avery Volunteer', 'Thu Duc', '2002-04-12', UserGender.OTHER],
  ['V2', 'Jordan Volunteer', 'Binh Thanh', '2001-08-20', UserGender.OTHER],
  ['V3', 'Alex Nguyen', 'Thu Duc', '2003-02-15', UserGender.MALE],
  ['V4', 'Emma Tran', 'District 7', '2002-06-10', UserGender.FEMALE],
  ['V5', 'Daniel Le', 'District 1', '2001-11-21', UserGender.MALE],
  ['V6', 'Olivia Pham', 'Binh Thanh', '2003-03-14', UserGender.FEMALE],
  ['V7', 'Lucas Vo', 'Thu Duc', '2002-09-18', UserGender.MALE],
  ['V8', 'Sophia Hoang', 'District 7', '2001-07-24', UserGender.FEMALE],
  ['V9', 'Henry Do', 'District 1', '2003-05-09', UserGender.MALE],
  ['V10', 'Mia Bui', 'Binh Thanh', null, null],
] as const;

const eventFixtures = [
  {
    key: 'E1',
    title: 'Community Clean-up',
    category: 'Environment',
    coordinator: 'CO1',
    status: EventStatus.UPCOMING,
    start: 7,
    end: 7,
    location: 'Thu Duc',
    address: 'Demo community park, Thu Duc, HCMC',
    description: 'Collect waste and promote environmental awareness.',
  },
  {
    key: 'E2',
    title: 'Free English Class',
    category: 'Education',
    coordinator: 'CO2',
    status: EventStatus.IN_PROGRESS,
    start: -1,
    end: 1,
    location: 'Binh Thanh',
    address: 'Demo learning center, Binh Thanh, HCMC',
    description: 'Provide free English lessons and speaking practice.',
  },
  {
    key: 'E3',
    title: 'Charity Food Distribution',
    category: 'Charity',
    coordinator: 'CO1',
    status: EventStatus.COMPLETED,
    start: -7,
    end: -6,
    location: 'District 1',
    address: 'Demo community kitchen, District 1, HCMC',
    description: 'Prepare and distribute food to the community.',
  },
  {
    key: 'E4',
    title: 'Community Health Support',
    category: 'Healthcare',
    coordinator: 'CO2',
    status: EventStatus.DRAFT,
    start: 10,
    end: 10,
    location: 'District 7',
    address: 'Demo health center, District 7, HCMC',
    description: 'Assist qualified staff with community health activities.',
  },
  {
    key: 'E5',
    title: 'Flood Relief Support',
    category: 'Disaster Relief',
    coordinator: 'CO1',
    status: EventStatus.CANCELLED,
    start: 14,
    end: 14,
    location: 'HCMC',
    address: 'Demo relief center, HCMC',
    description: 'Collect donations and coordinate relief supplies.',
  },
  {
    key: 'E6',
    title: 'Schedule Planning Demo',
    category: 'Environment',
    coordinator: 'CO1',
    status: EventStatus.UPCOMING,
    start: 3,
    end: 3,
    location: 'Thu Duc',
    address: 'Demo community park, Thu Duc, HCMC',
    description: 'Review-mode scheduling demo with overlapping applications.',
  },
] as const;

// dayOffset is relative to the parent event's startDate.
const shiftFixtures = [
  {
    key: 'S1',
    event: 'E1',
    name: 'Waste Collection',
    dayOffset: 0,
    start: '07:00',
    end: '11:00',
    quota: 4,
    exp: false,
    description: 'Collect and sort waste.',
  },
  {
    key: 'S2',
    event: 'E1',
    name: 'Community Awareness',
    dayOffset: 0,
    start: '09:00',
    end: '12:00',
    quota: 5,
    exp: false,
    description: 'Share environmental awareness information.',
  },
  {
    key: 'S3',
    event: 'E2',
    name: 'Beginner English',
    dayOffset: 0,
    start: '08:00',
    end: '10:00',
    quota: 5,
    exp: false,
    description: 'Teach beginner English.',
  },
  {
    key: 'S4',
    event: 'E2',
    name: 'English Practice',
    dayOffset: 1,
    start: '13:00',
    end: '17:00',
    quota: 5,
    exp: false,
    description: 'Support speaking practice.',
  },
  {
    key: 'S5',
    event: 'E3',
    name: 'Food Preparation',
    dayOffset: 0,
    start: '07:00',
    end: '10:00',
    quota: 5,
    exp: false,
    description: 'Prepare and package meals.',
  },
  {
    key: 'S6',
    event: 'E3',
    name: 'Food Distribution',
    dayOffset: 1,
    start: '08:00',
    end: '11:00',
    quota: 5,
    exp: false,
    description: 'Distribute prepared meals.',
  },
  {
    key: 'S7',
    event: 'E4',
    name: 'Health Screening Support',
    dayOffset: 0,
    start: '07:00',
    end: '11:00',
    quota: 6,
    exp: true,
    description: 'Assist qualified screening staff.',
  },
  {
    key: 'S8',
    event: 'E4',
    name: 'First Aid Support',
    dayOffset: 0,
    start: '13:00',
    end: '17:00',
    quota: 4,
    exp: true,
    description: 'Support qualified first aid staff.',
  },
  {
    key: 'S9',
    event: 'E5',
    name: 'Donation Collection',
    dayOffset: 0,
    start: '07:00',
    end: '11:00',
    quota: 8,
    exp: false,
    description: 'Receive and organize donations.',
  },
  {
    key: 'S10',
    event: 'E5',
    name: 'Relief Coordination',
    dayOffset: 0,
    start: '13:00',
    end: '17:00',
    quota: 8,
    exp: false,
    description: 'Coordinate relief supplies.',
  },
  {
    key: 'S11',
    event: 'E6',
    name: 'Morning clean-up',
    dayOffset: 0,
    start: '07:00',
    end: '11:00',
    quota: 6,
    exp: false,
    description: 'Morning clean-up applications.',
  },
  {
    key: 'S12',
    event: 'E6',
    name: 'Afternoon clean-up',
    dayOffset: 0,
    start: '13:00',
    end: '17:00',
    quota: 6,
    exp: false,
    description: 'Afternoon clean-up applications.',
  },
  {
    key: 'S13',
    event: 'E6',
    name: 'Medical tent',
    dayOffset: 0,
    start: '07:00',
    end: '11:00',
    quota: 3,
    exp: false,
    description: 'First aid volunteers required.',
  },
  {
    key: 'S14',
    event: 'E6',
    name: 'Requirement change example',
    dayOffset: 0,
    start: '18:00',
    end: '19:00',
    quota: 1,
    exp: false,
    description: 'Confirmed before First Aid requirement was added.',
  },
  {
    key: 'S15',
    event: 'E6',
    name: 'First Aid support',
    dayOffset: 0,
    start: '20:00',
    end: '23:00',
    quota: 5,
    exp: false,
    description: 'Three qualified applicants, two applicants missing First Aid.',
  },
] as const;

const volunteerSkillFixtures = [
  ['V1', ['Communication', 'Teamwork', 'Logistics']],
  ['V2', ['Communication', 'Teamwork', 'Teaching']],
  ['V3', ['Communication', 'Teamwork', 'First Aid']],
  ['V4', ['Communication', 'Event Management', 'Logistics']],
  ['V5', ['Communication', 'Teaching', 'Computer Skills']],
  ['V6', ['Communication', 'Teaching', 'Photography']],
  ['V7', ['Teamwork', 'Logistics', 'Fundraising']],
  ['V8', ['Communication', 'First Aid', 'Event Management']],
  ['V9', ['Communication', 'Photography', 'Computer Skills']],
  ['V10', ['Communication', 'Leadership', 'Fundraising', 'First Aid']],
] as const;

const shiftSkillFixtures = [
  ['S1', ['Teamwork']],
  ['S2', ['Communication']],
  ['S3', ['Communication', 'Teaching']],
  ['S4', ['Teaching']],
  ['S5', ['Logistics']],
  ['S6', ['Communication', 'Teamwork']],
  ['S7', ['First Aid', 'Communication']],
  ['S8', ['First Aid', 'Event Management']],
  ['S9', ['Logistics', 'Fundraising']],
  ['S10', ['Leadership']],
  ['S13', ['First Aid']],
  ['S15', ['First Aid']],
] as const;

const scheduleFixtures = [
  { shift: 'S1', volunteers: ['V1', 'V2', 'V3', 'V7'], assigned: true },
  { shift: 'S2', volunteers: ['V4', 'V6', 'V8'], assigned: true },
  { shift: 'S2', volunteers: ['V2'], assigned: false },
  { shift: 'S3', volunteers: ['V2', 'V5', 'V6'], assigned: true },
  { shift: 'S4', volunteers: ['V2', 'V5', 'V6'], assigned: true },
  { shift: 'S5', volunteers: ['V1', 'V4', 'V7'], assigned: true },
  { shift: 'S6', volunteers: ['V1', 'V2', 'V3'], assigned: true },
] as const;

const attendanceFixtures = [
  ['V1', 'S5', AttendanceStatus.PRESENT, '06:55'],
  ['V4', 'S5', AttendanceStatus.ABSENT, null],
  ['V7', 'S5', AttendanceStatus.PRESENT, '06:58'],
  ['V1', 'S6', AttendanceStatus.PRESENT, '07:55'],
  ['V2', 'S6', AttendanceStatus.PRESENT, '07:58'],
  ['V3', 'S6', AttendanceStatus.ABSENT, null],
  ['V2', 'S3', AttendanceStatus.PRESENT, '07:55'],
  ['V5', 'S3', AttendanceStatus.PRESENT, '07:57'],
  ['V6', 'S3', AttendanceStatus.ABSENT, null],
  ['V2', 'S4', AttendanceStatus.PENDING, null],
] as const;

function getRequired<T>(map: Map<string, T>, key: string): T {
  const value = map.get(key);
  if (value === undefined) throw new Error(`Missing seed reference: ${key}`);
  return value;
}

function dateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function todayInVietnam(): Date {
  const localDate = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return dateOnly(localDate);
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

// PostgreSQL TIME: use a UTC Date carrier to retain the intended wall-clock time.
function timeOnly(clock: string): Date {
  return new Date(`1970-01-01T${clock}:00.000Z`);
}

// Check-in is a real instant. Interpret the fixture clock in Vietnam (UTC+7).
function checkinAt(date: Date, clock: string): Date {
  return new Date(`${date.toISOString().slice(0, 10)}T${clock}:00+07:00`);
}

// Stable fixture identity for Event and Shift, which have no suitable UNIQUE key.
function marker(key: string): string {
  return `[seed:CVC-6:${key}]`;
}

function assertLocalSeedTarget(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo seed is not allowed in production.');
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is missing.');
  const url = new URL(databaseUrl);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error('Demo seed is restricted to a local PostgreSQL host.');
  }
}

async function main(): Promise<void> {
  assertLocalSeedTarget();
  const password = await bcrypt.hash('123456', 10);

  await prisma.$transaction(
    async (tx) => {
      const userIds = new Map<string, number>();
      const categoryIds = new Map<string, number>();
      const skillIds = new Map<string, number>();
      const events = new Map<string, { id: number; startDate: Date }>();
      const shifts = new Map<string, { id: number; shiftDate: Date }>();

      // 1. Users: 2 coordinators + 10 volunteers. Preserve existing accounts.
      const users = [
        {
          key: 'CO1',
          email: 'coordinator@example.com',
          fullName: 'Casey Coordinator',
          role: UserRole.COORDINATOR,
          status: UserStatus.ACTIVE,
          isAvailable: null,
          location: 'HCMC',
          dateOfBirth: null,
          gender: null,
        },
        {
          key: 'CO2',
          email: 'coordinator2@example.com',
          fullName: 'Taylor Coordinator',
          role: UserRole.COORDINATOR,
          status: UserStatus.ACTIVE,
          isAvailable: null,
          location: 'HCMC',
          dateOfBirth: null,
          gender: null,
        },
        ...volunteers.map(([key, fullName, location, dob, gender], index) => ({
          key,
          email: `volunteer${index + 1}@example.com`,
          fullName,
          role: UserRole.VOLUNTEER,
          status: key === 'V9' ? UserStatus.INACTIVE : UserStatus.ACTIVE,
          isAvailable: key !== 'V9' && key !== 'V10',
          location,
          dateOfBirth: dob ? dateOnly(dob) : null,
          gender,
        })),
      ];

      for (const { key, ...data } of users) {
        const user = await tx.user.upsert({
          where: { email: data.email },
          update: {},
          create: { ...data, password },
        });
        if (user.role !== data.role) {
          throw new Error(`Existing demo email has an unexpected role: ${data.email}`);
        }
        userIds.set(key, user.id);
      }

      // 2. Event categories (6).
      for (const categoryName of categories) {
        const category = await tx.eventCategory.upsert({
          where: { categoryName },
          update: {},
          create: { categoryName },
        });
        categoryIds.set(categoryName, category.id);
      }

      // 3. Skills (10).
      for (const skillName of skills) {
        const skill = await tx.skill.upsert({
          where: { skillName },
          update: {},
          create: { skillName },
        });
        skillIds.set(skillName, skill.id);
      }

      // 4. Events. Keep legacy fixture dates, refresh the planning demo relative to today.
      const anchor = await tx.event.findMany({
        where: { description: { startsWith: marker('E1') } },
        take: 2,
      });
      if (anchor.length > 1) throw new Error('Duplicate seed marker: E1');
      const baseDate = anchor.length ? addDays(anchor[0]!.startDate, -7) : todayInVietnam();

      for (const fixture of eventFixtures) {
        const found = await tx.event.findMany({
          where: { description: { startsWith: marker(fixture.key) } },
          take: 2,
        });
        if (found.length > 1) throw new Error(`Duplicate seed marker: ${fixture.key}`);
        const demoDate = addDays(todayInVietnam(), 3);
        const eventData = {
          title: fixture.title,
          coordinatorId: getRequired(userIds, fixture.coordinator),
          categoryId: getRequired(categoryIds, fixture.category),
          description: `${marker(fixture.key)} ${fixture.description}`,
          location: fixture.location,
          address: fixture.address,
          startDate: fixture.key === 'E6' ? demoDate : addDays(baseDate, fixture.start),
          endDate: fixture.key === 'E6' ? demoDate : addDays(baseDate, fixture.end),
          status: fixture.status,
          ...(fixture.key === 'E6' ? { applicationMode: ApplicationMode.REVIEW } : {}),
        };
        const event = found[0]
          ? fixture.key === 'E6'
            ? await tx.event.update({ where: { id: found[0].id }, data: eventData })
            : found[0]
          : await tx.event.create({ data: eventData });
        events.set(fixture.key, event);
      }

      // 5. Volunteer skills (30).
      for (const [volunteer, names] of volunteerSkillFixtures) {
        const volunteerId = getRequired(userIds, volunteer);
        for (const name of names) {
          const skillId = getRequired(skillIds, name);
          await tx.volunteerSkill.upsert({
            where: { volunteerId_skillId: { volunteerId, skillId } },
            update: {},
            create: { volunteerId, skillId },
          });
        }
      }

      // 6. Shifts. The planning demo's shift dates refresh with its event date.
      for (const fixture of shiftFixtures) {
        const event = getRequired(events, fixture.event);
        const found = await tx.shift.findMany({
          where: { eventId: event.id, description: { startsWith: marker(fixture.key) } },
          take: 2,
        });
        if (found.length > 1) throw new Error(`Duplicate seed marker: ${fixture.key}`);
        const shiftData = {
          eventId: event.id,
          shiftName: fixture.name,
          shiftDate: addDays(event.startDate, fixture.dayOffset),
          startTime: timeOnly(fixture.start),
          endTime: timeOnly(fixture.end),
          quota: fixture.quota,
          description: `${marker(fixture.key)} ${fixture.description}`,
          expRequired: fixture.exp,
          qrToken: null,
          qrExpiresAt: null,
        };
        const shift = found[0]
          ? fixture.event === 'E6'
            ? await tx.shift.update({ where: { id: found[0].id }, data: shiftData })
            : found[0]
          : await tx.shift.create({ data: shiftData });
        shifts.set(fixture.key, shift);
      }

      // 7. Required shift skills.
      for (const [shiftKey, names] of shiftSkillFixtures) {
        const shiftId = getRequired(shifts, shiftKey).id;
        for (const name of names) {
          const skillId = getRequired(skillIds, name);
          await tx.shiftSkillRequired.upsert({
            where: { shiftId_skillId: { shiftId, skillId } },
            update: {},
            create: { shiftId, skillId },
          });
        }
      }

      // 8. Legacy schedules (20): 19 assigned, 1 cancelled.
      for (const fixture of scheduleFixtures) {
        const shiftId = getRequired(shifts, fixture.shift).id;
        for (const volunteer of fixture.volunteers) {
          const volunteerId = getRequired(userIds, volunteer);
          await tx.schedule.upsert({
            where: { volunteerId_shiftId: { volunteerId, shiftId } },
            update: {},
            create: {
              volunteerId,
              shiftId,
              status: fixture.assigned ? ScheduleStatus.CONFIRMED : ScheduleStatus.CANCELLED,
              notes: fixture.assigned ? null : 'Demo cancelled assignment',
            },
          });
        }
      }

      // 8b. Review-mode planning demo: 10 morning, 4 afternoon, 3 medical applicants,
      // and one existing confirmation that becomes ineligible after a requirement change.
      const demoApplications: Array<{ shift: string; volunteer: string; status: ScheduleStatus }> =
        [
          ...['V3', 'V8', 'V1', 'V2', 'V4', 'V5', 'V6', 'V7', 'V9', 'V10'].map((volunteer) => ({
            shift: 'S11',
            volunteer,
            status: ScheduleStatus.PENDING,
          })),
          ...['V1', 'V2', 'V3', 'V4'].map((volunteer) => ({
            shift: 'S12',
            volunteer,
            status: ScheduleStatus.PENDING,
          })),
          ...['V3', 'V8', 'V5'].map((volunteer) => ({
            shift: 'S13',
            volunteer,
            status: ScheduleStatus.PENDING,
          })),
          { shift: 'S14', volunteer: 'V6', status: ScheduleStatus.CONFIRMED },
          ...['V3', 'V8', 'V10', 'V5', 'V2'].map((volunteer) => ({
            shift: 'S15',
            volunteer,
            status: ScheduleStatus.PENDING,
          })),
        ];
      for (const [index, fixture] of demoApplications.entries()) {
        const shift = getRequired(shifts, fixture.shift);
        const volunteerId = getRequired(userIds, fixture.volunteer);
        const appliedAt = new Date(
          shift.shiftDate.getTime() - 2 * 24 * 60 * 60 * 1000 + index * 60_000,
        );
        await tx.schedule.upsert({
          where: { volunteerId_shiftId: { volunteerId, shiftId: shift.id } },
          update: { status: fixture.status, appliedAt, notes: null },
          create: { volunteerId, shiftId: shift.id, status: fixture.status, appliedAt },
        });
      }

      // Model a newly added skill requirement: V6 was confirmed before First Aid was required.
      const changedRequirementShift = getRequired(shifts, 'S14');
      await tx.shiftSkillRequired.deleteMany({ where: { shiftId: changedRequirementShift.id } });
      await tx.shiftSkillRequired.create({
        data: {
          shiftId: changedRequirementShift.id,
          skillId: getRequired(skillIds, 'First Aid'),
        },
      });

      // 9. Attendances (10). A schedule must exist before its attendance.
      for (const [volunteer, shiftKey, status, clock] of attendanceFixtures) {
        const volunteerId = getRequired(userIds, volunteer);
        const shift = getRequired(shifts, shiftKey);
        const shiftId = shift.id;
        const schedule = await tx.schedule.findUniqueOrThrow({
          where: { volunteerId_shiftId: { volunteerId, shiftId } },
        });
        // Do not add a new attendance to a schedule cancelled during testing.
        const existingAttendance = await tx.attendance.findUnique({
          where: { volunteerId_shiftId: { volunteerId, shiftId } },
        });
        if (existingAttendance) continue;
        if (schedule.status !== ScheduleStatus.CONFIRMED) {
          throw new Error(
            `Cannot seed attendance for cancelled schedule: ${volunteer}/${shiftKey}`,
          );
        }
        await tx.attendance.create({
          data: {
            volunteerId,
            shiftId,
            status,
            checkinTime: clock ? checkinAt(shift.shiftDate, clock) : null,
          },
        });
      }
    },
    { maxWait: 5000, timeout: 60000 },
  );

  console.log('Database seed completed.');
  console.log('Expected fixture counts on a clean database:');
  console.table({
    users: 12,
    event_categories: 6,
    skills: 10,
    events: 6,
    shifts: 15,
    volunteer_skills: 31,
    shift_skills_required: 18,
    schedules: 43,
    attendances: 10,
  });
  console.log('Total: 151 fixture records on a clean database. Existing records were preserved.');
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
