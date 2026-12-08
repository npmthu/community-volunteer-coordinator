import type { PrismaClient } from '@prisma/client';

export function createHealthRepository(prisma: PrismaClient) {
  return {
    async check(): Promise<{ status: string }> {
      await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
      return { status: 'ok' };
    },
  };
}
