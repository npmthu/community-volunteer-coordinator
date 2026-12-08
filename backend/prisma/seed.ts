import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const users = [
    { email: 'coordinator@example.com', name: 'Casey Coordinator', role: UserRole.COORDINATOR },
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
}

main()
  .catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
