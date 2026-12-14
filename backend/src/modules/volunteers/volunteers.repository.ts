import type { Prisma, PrismaClient } from '@prisma/client';
import type { VolunteerSearch } from './volunteers.validation.js';

const orderByField = {
  FULL_NAME: 'fullName',
  JOINED_DATE: 'joinedDate',
} as const;

export function createVolunteersRepository(prisma: PrismaClient) {
  return {
    async list(input: VolunteerSearch) {
      const where: Prisma.UserWhereInput = {
        role: 'VOLUNTEER',
        status: input.status ?? 'ACTIVE',
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
        ...(input.gender ? { gender: input.gender } : {}),
        ...(input.location ? { location: { contains: input.location, mode: 'insensitive' } } : {}),
        ...(input.skillId ? { volunteerSkills: { some: { skillId: input.skillId } } } : {}),
        ...(input.search
          ? {
              OR: [
                { fullName: { contains: input.search, mode: 'insensitive' } },
                { email: { contains: input.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      };
      const direction = input.sortDirection.toLowerCase() as Prisma.SortOrder;
      const skip = (input.page - 1) * input.limit;

      const [items, totalCount] = await Promise.all([
        prisma.user.findMany({
          where,
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            status: true,
            location: true,
            gender: true,
            isAvailable: true,
            joinedDate: true,
            volunteerSkills: {
              select: { skill: { select: { id: true, skillName: true } } },
            },
          },
          orderBy: [{ [orderByField[input.sortField]]: direction }, { id: 'asc' }],
          skip,
          take: input.limit,
        }),
        prisma.user.count({ where }),
      ]);

      return { items, totalCount };
    },
  };
}
