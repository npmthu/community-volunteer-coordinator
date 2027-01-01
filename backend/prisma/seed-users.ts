import { UserRole, UserStatus, UserGender, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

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
  'Project Coordination',
  'Public Speaking',
  'Cooking',
  'Data Entry',
  'Community Outreach',
] as const;

const givenNames = ['Minh', 'Linh', 'Anh', 'Bao', 'Thao', 'Khang', 'Mai', 'Huy', 'Ngoc', 'Quang'];

const familyNames = ['Nguyen', 'Tran', 'Le', 'Pham', 'Vo', 'Hoang', 'Do', 'Bui', 'Phan', 'Dang'];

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

const demoUserSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
  isAvailable: true,
  isEmailVerified: true,
} satisfies Prisma.UserSelect;

export type DemoUser = Prisma.UserGetPayload<{
  select: typeof demoUserSelect;
}>;

export interface DemoUsers {
  coordinators: DemoUser[];
  volunteers: DemoUser[];
  skillIds: Map<string, number>;
  categoryIds: Map<string, number>;
}

async function ensureUser(
  tx: Prisma.TransactionClient,
  data: Prisma.UserCreateInput,
): Promise<DemoUser> {
  const existing = await tx.user.findUnique({
    where: { email: data.email },
    select: demoUserSelect,
  });

  if (existing) {
    if (existing.role !== data.role) {
      throw new Error(`Unexpected role: ${data.email}`);
    }
    return existing;
  }

  return tx.user.create({
    data,
    select: demoUserSelect,
  });
}

const planningAccounts = [
  { email: 'cvc.demo.tutor@example.com', fullName: 'Nguyen Lan' },
  { email: 'cvc.demo.returning@example.com', fullName: 'Tran Son' },
  { email: 'cvc.demo.newcomer@example.com', fullName: 'Le Ha' },
  { email: 'cvc.demo.helper@example.com', fullName: 'Pham Nam' },
] as const;

function demoPasswordHash() {
  return bcrypt.hash(process.env.DEMO_SEED_PASSWORD || '123456', 10);
}

export async function ensurePlanningVolunteers(tx: Prisma.TransactionClient) {
  const password = await demoPasswordHash();
  const volunteers: DemoUser[] = [];
  for (const account of planningAccounts) {
    const person = await ensureUser(tx, {
      ...account,
      password,
      role: UserRole.VOLUNTEER,
      status: UserStatus.ACTIVE,
      isAvailable: true,
      isEmailVerified: true,
    });
    if (person.status !== UserStatus.ACTIVE)
      throw new Error(`Inactive planner fixture: ${account.email}`);
    volunteers.push(person);
  }
  return volunteers;
}

export async function seedDemoUsers(tx: Prisma.TransactionClient): Promise<DemoUsers> {
  const password = await demoPasswordHash();

  const coordinators: DemoUser[] = [];
  const volunteers: DemoUser[] = [];
  const skillIds = new Map<string, number>();
  const categoryIds = new Map<string, number>();

  for (const categoryName of categories) {
    const category = await tx.eventCategory.upsert({
      where: { categoryName },
      update: {},
      create: { categoryName },
    });

    categoryIds.set(categoryName, category.id);
  }

  for (const skillName of skills) {
    const skill = await tx.skill.upsert({
      where: { skillName },
      update: {},
      create: { skillName },
    });

    skillIds.set(skillName, skill.id);
  }

  for (let i = 1; i <= 5; i++) {
    coordinators.push(
      await ensureUser(tx, {
        email: `cvc.demo.coordinator${i}@example.com`,
        fullName: `${givenNames[i - 1]} Coordinator`,
        password,
        role: UserRole.COORDINATOR,
        status: UserStatus.ACTIVE,
        isAvailable: null,
        isEmailVerified: true,
        location: locations[i - 1],
      }),
    );
  }

  for (let i = 1; i <= 100; i++) {
    const index = i - 1;

    const inactive = [5, 7, 8].includes(i) || (i > 15 && i % 10 === 5);

    const unavailable = [6, 8].includes(i) || (i > 15 && i % 10 === 8);

    const unverified = i === 9 || (i > 15 && i % 20 === 9);

    const gender =
      i % 10 === 0 ? null : [UserGender.MALE, UserGender.FEMALE, UserGender.OTHER][index % 3];

    const volunteer = await ensureUser(tx, {
      email: `cvc.demo.volunteer${i}@example.com`,
      fullName: `${familyNames[Math.floor(index / 10)]} ${givenNames[index % 10]}`,
      password,
      role: UserRole.VOLUNTEER,
      status: inactive ? UserStatus.INACTIVE : UserStatus.ACTIVE,
      isAvailable: !unavailable,
      isEmailVerified: !unverified,
      gender,
      location: locations[index % locations.length],
      dateOfBirth:
        i % 10 === 0 ? null : new Date(Date.UTC(1998 + (i % 8), index % 12, 1 + (index % 27))),
    });

    volunteers.push(volunteer);

    if (i % 10 === 0) continue;

    const volunteerSkills = Array.from(
      { length: 1 + (i % 4) },
      (_, offset) => skills[(index + offset * 3) % skills.length],
    );

    const data = volunteerSkills.map((name) => {
      const skillId = skillIds.get(name);

      if (skillId === undefined) {
        throw new Error(`Missing skill: ${name}`);
      }

      return {
        volunteerId: volunteer.id,
        skillId,
      };
    });

    await tx.volunteerSkill.createMany({
      data,
      skipDuplicates: true,
    });
  }

  const existingVolunteers = await tx.user.findMany({
    where: {
      role: UserRole.VOLUNTEER,
      // Keep planner-only accounts out of ordinary skills and fill targets on reruns.
      email: { notIn: planningAccounts.map((account) => account.email) },
      id: {
        notIn: volunteers.map((user) => user.id),
      },
    },
    select: demoUserSelect,
    orderBy: { id: 'asc' },
  });

  for (const [index, volunteer] of existingVolunteers.entries()) {
    const availableSkills = [...skillIds.values()];

    const selectedSkills = Array.from(
      { length: 1 + (index % 4) },
      (_, offset) => availableSkills[(index + offset * 3) % availableSkills.length]!,
    );

    await tx.volunteerSkill.createMany({
      data: selectedSkills.map((skillId) => ({
        volunteerId: volunteer.id,
        skillId,
      })),
      skipDuplicates: true,
    });
  }

  volunteers.push(...existingVolunteers);

  return {
    coordinators,
    volunteers,
    skillIds,
    categoryIds,
  };
}

export async function loadDemoUsers(tx: Prisma.TransactionClient): Promise<DemoUsers> {
  async function load(role: string, count: number) {
    const emails = Array.from(
      { length: count },
      (_, index) => `cvc.demo.${role}${index + 1}@example.com`,
    );

    const records = await tx.user.findMany({
      where: { email: { in: emails } },
      select: demoUserSelect,
    });

    const byEmail = new Map(records.map((user) => [user.email, user]));

    return emails.map((email) => {
      const user = byEmail.get(email);

      if (!user || user.role !== role.toUpperCase()) {
        throw new Error(`Missing demo account: ${email}. Run the full seed first.`);
      }

      return user;
    });
  }

  const coordinators = await load('coordinator', 5);
  const volunteers = await load('volunteer', 100);

  const categoryIds = new Map<string, number>();
  const skillIds = new Map<string, number>();

  for (const categoryName of categories) {
    const category = await tx.eventCategory.findUniqueOrThrow({
      where: { categoryName },
    });

    categoryIds.set(categoryName, category.id);
  }

  for (const skillName of skills) {
    const skill = await tx.skill.findUniqueOrThrow({
      where: { skillName },
    });

    skillIds.set(skillName, skill.id);
  }

  return {
    coordinators,
    volunteers,
    categoryIds,
    skillIds,
  };
}
