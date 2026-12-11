import type { PrismaClient } from '@prisma/client';
import type { UserRole } from '@prisma/client';
import DataLoader from 'dataloader';
import type { IncomingHttpHeaders } from 'node:http';

export interface CurrentUser {
  id: string;
  role: UserRole;
}

export interface GraphQLContext {
  prisma: PrismaClient;
  currentUser: CurrentUser | null;
  signedUpCountLoader: DataLoader<string, number>;
  requiredSkillsLoader: DataLoader<string, Array<{ id: string; name: string }>>;
}

export async function createGraphQLContext(
  prisma: PrismaClient,
  headers: IncomingHttpHeaders,
): Promise<GraphQLContext> {
  const headerUserId = headers['x-user-id'];
  const userId = Array.isArray(headerUserId) ? headerUserId[0] : headerUserId;
  const user = userId
    ? await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
      })
    : null;

  const signedUpCountLoader = new DataLoader<string, number>(async (ids) => {
    const counts = await prisma.schedule.groupBy({
      by: ['shiftId'],
      where: { shiftId: { in: [...ids] }, isAssigned: true },
      _count: { _all: true },
    });
    const countsById = new Map(counts.map((count) => [count.shiftId, count._count._all]));
    return ids.map((id) => countsById.get(id) ?? 0);
  });

  const requiredSkillsLoader = new DataLoader<string, Array<{ id: string; name: string }>>(
    async (ids) => ids.map(() => []),
  );

  return {
    prisma,
    currentUser: user,
    signedUpCountLoader,
    requiredSkillsLoader,
  };
}
