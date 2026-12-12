import type { PrismaClient } from '@prisma/client';
import DataLoader from 'dataloader';
import type { Request } from 'express';
import { prisma } from '../lib/prisma.js'; // import đúng instance prisma
import { getUserFromToken, type AuthUser } from '../middleware/auth.js';

export type CurrentUser = AuthUser | null;

export interface GraphQLContext {
  prisma: PrismaClient;
  currentUser: CurrentUser;
  req: Request;
  signedUpCountLoader: DataLoader<number, number>;
  viewerSignedUpLoader: DataLoader<number, boolean>;
  requiredSkillsLoader: DataLoader<number, Array<{ id: number; name: string }>>;
}

export const createContext = ({ req }: { req: Request }): GraphQLContext => {
  const currentUser = getUserFromToken(req);
  const signedUpCountLoader = new DataLoader<number, number>(async (ids) => {
    const counts = await prisma.schedule.groupBy({
      by: ['shiftId'],
      where: { shiftId: { in: [...ids] }, isAssigned: true },
      _count: { _all: true },
    });
    const countsById = new Map(counts.map((count) => [count.shiftId, count._count._all]));
    return ids.map((id) => countsById.get(id) ?? 0);
  });
  const viewerSignedUpLoader = new DataLoader<number, boolean>(async (ids) => {
    if (!currentUser) return ids.map(() => false);
    const schedules = await prisma.schedule.findMany({
      where: {
        volunteerId: currentUser.userId,
        shiftId: { in: [...ids] },
        isAssigned: true,
      },
      select: { shiftId: true },
    });
    const signedUpShiftIds = new Set(schedules.map((schedule) => schedule.shiftId));
    return ids.map((id) => signedUpShiftIds.has(id));
  });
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
    viewerSignedUpLoader,
    requiredSkillsLoader,
  };
};
