import { UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';

async function main(): Promise<void> {
  const defaultPassword = await bcrypt.hash('123456', 10);

  const users = [
    {
      email: 'coordinator@example.com',
      fullName: 'Casey Coordinator',
      password: defaultPassword,
      role: UserRole.COORDINATOR,
    },
    {
      email: 'volunteer1@example.com',
      fullName: 'Avery Volunteer',
      password: defaultPassword,
      role: UserRole.VOLUNTEER,
    },
    {
      email: 'volunteer2@example.com',
      fullName: 'Jordan Volunteer',
      password: defaultPassword,
      role: UserRole.VOLUNTEER,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { fullName: user.fullName, role: user.role },
      create: {
        email: user.email,
        password: user.password,
        fullName: user.fullName,
        role: user.role,
      },
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
