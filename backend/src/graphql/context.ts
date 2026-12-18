import { ScheduleStatus, type PrismaClient } from '@prisma/client';
import DataLoader from 'dataloader';
import type { Request } from 'express';
import { prisma } from '../lib/prisma.js';
import { getUserFromToken, type AuthUser } from '../middleware/auth.js';

export type CurrentUser = AuthUser | null;

export interface GraphQLContext {
  prisma: PrismaClient;
  currentUser: CurrentUser;
  req: Request;
  signedUpCountLoader: DataLoader<number, number>;
  pendingCountLoader: DataLoader<number, number>;
  waitlistedCountLoader: DataLoader<number, number>;
  viewerSignedUpLoader: DataLoader<number, boolean>;
  requiredSkillsLoader: DataLoader<number, Array<{ id: number; name: string }>>;
}

export function createViewerSignedUpLoader(
  prismaClient: Pick<PrismaClient, 'schedule'>,
  currentUser: CurrentUser,
): DataLoader<number, boolean> {
  return new DataLoader<number, boolean>(async (ids) => {
    if (!currentUser) return ids.map(() => false);
    const schedules = await prismaClient.schedule.findMany({
      where: {
        volunteerId: currentUser.userId,
        shiftId: { in: [...ids] },
        status: ScheduleStatus.CONFIRMED,
      },
      select: { shiftId: true },
    });
    const signedUpShiftIds = new Set(schedules.map((schedule) => schedule.shiftId));
    return ids.map((id) => signedUpShiftIds.has(id));
  });
}

function createScheduleCountLoader(
  prismaClient: Pick<PrismaClient, 'schedule'>,
  status: ScheduleStatus,
): DataLoader<number, number> {
  return new DataLoader<number, number>(async (ids) => {
    const counts = await prismaClient.schedule.groupBy({
      by: ['shiftId'],
      where: { shiftId: { in: [...ids] }, status },
      _count: { _all: true },
    });
    const countsById = new Map(counts.map((count) => [count.shiftId, count._count._all]));
    return ids.map((id) => countsById.get(id) ?? 0);
  });
}

export const createContext = ({ req }: { req: Request }): GraphQLContext => {
  const currentUser = getUserFromToken(req);
  const signedUpCountLoader = createScheduleCountLoader(prisma, ScheduleStatus.CONFIRMED);
  const pendingCountLoader = createScheduleCountLoader(prisma, ScheduleStatus.PENDING);
  const waitlistedCountLoader = createScheduleCountLoader(prisma, ScheduleStatus.WAITLISTED);
  const viewerSignedUpLoader = createViewerSignedUpLoader(prisma, currentUser);
  const requiredSkillsLoader = new DataLoader<number, Array<{ id: number; name: string }>>(
    async (ids) => {
      const records = await prisma.shiftSkillRequired.findMany({
        where: { shiftId: { in: [...ids] } },
        include: { skill: { select: { id: true, skillName: true } } },
      });
      const skillsByShift = new Map<number, Array<{ id: number; name: string }>>();
      for (const record of records) {
        const skills = skillsByShift.get(record.shiftId) ?? [];
        skills.push({ id: record.skill.id, name: record.skill.skillName });
        skillsByShift.set(record.shiftId, skills);
      }
      return ids.map((id) => skillsByShift.get(id) ?? []);
    },
  );

  return {
    prisma,
    currentUser,
    req,
    signedUpCountLoader,
    pendingCountLoader,
    waitlistedCountLoader,
    viewerSignedUpLoader,
    requiredSkillsLoader,
  };
};
