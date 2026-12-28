import type { EventStatus, Prisma, PrismaClient } from '@prisma/client';
import type { VolunteerListInput } from './volunteers.validation.js';

const ACTIVE_SCHEDULE_EVENT_STATUSES: EventStatus[] = ['UPCOMING', 'IN_PROGRESS', 'COMPLETED'];
const PRIVATE_PROFILE_EVENT_STATUSES: EventStatus[] = ['UPCOMING', 'IN_PROGRESS'];

function computeSearchRelevance(fullName: string, search: string): number {
  const name = fullName.trim().toLowerCase();
  const term = search.trim().toLowerCase();
  if (!term) return 0;
  if (name === term) return 0;
  if (name.startsWith(term)) return 1;
  if (name.split(/\s+/).some((part) => part.startsWith(term))) return 2;
  return 3;
}

export function createVolunteersReadRepository(prisma: PrismaClient) {
  const buildBaseWhere = (input: VolunteerListInput): Prisma.UserWhereInput => ({
    role: 'VOLUNTEER',
    ...(input.accountStatus ? { status: input.accountStatus } : {}),
    ...(input.location ? { location: { equals: input.location, mode: 'insensitive' } } : {}),
    ...(input.skillId ? { volunteerSkills: { some: { skillId: input.skillId } } } : {}),
    ...(input.search ? { fullName: { contains: input.search, mode: 'insensitive' } } : {}),
  });

  const buildRelationSelect = (coordinatorId: number) => ({
    id: true,
    fullName: true,
    email: true,
    phone: true,
    dateOfBirth: true,
    gender: true,
    location: true,
    status: true,
    isAvailable: true,
    volunteerSkills: {
      select: { skill: { select: { id: true, skillName: true } } },
    },
    managingCoordinators: {
      where: { coordinatorId },
      select: { coordinatorId: true },
    },
    schedules: {
      where: {
        isAssigned: true,
        shift: { event: { coordinatorId } },
      },
      select: {
        isAssigned: true,
        shift: {
          select: {
            event: { select: { coordinatorId: true, status: true } },
          },
        },
      },
    },
  });

  const buildScheduleRelationshipScope = (coordinatorId: number): Prisma.UserWhereInput => ({
    schedules: {
      some: {
        isAssigned: true,
        shift: {
          event: {
            coordinatorId,
            status: { in: ACTIVE_SCHEDULE_EVENT_STATUSES },
          },
        },
      },
    },
  });

  const buildMyVolunteersScope = (coordinatorId: number): Prisma.UserWhereInput => ({
    OR: [
      { managingCoordinators: { some: { coordinatorId } } },
      buildScheduleRelationshipScope(coordinatorId),
    ],
  });

  const getTabCounts = async (coordinatorId: number) => {
    const [myVolunteersCount, allVolunteersCount] = await Promise.all([
      prisma.user.count({
        where: { role: 'VOLUNTEER', ...buildMyVolunteersScope(coordinatorId) },
      }),
      prisma.user.count({ where: { role: 'VOLUNTEER' } }),
    ]);

    return { myVolunteersCount, allVolunteersCount };
  };

  const paginate = async (
    where: Prisma.UserWhereInput,
    coordinatorId: number,
    input: VolunteerListInput,
  ) => {
    const skip = (input.page - 1) * input.pageSize;
    const searchTerm = input.search?.trim();

    if (searchTerm) {
      const [matchedRows, tabCounts] = await Promise.all([
        prisma.user.findMany({
          where,
          select: buildRelationSelect(coordinatorId),
        }),
        getTabCounts(coordinatorId),
      ]);

      const sorted = matchedRows.sort(
        (a, b) =>
          computeSearchRelevance(a.fullName, searchTerm) -
            computeSearchRelevance(b.fullName, searchTerm) ||
          a.fullName.localeCompare(b.fullName) ||
          a.id - b.id,
      );

      return {
        items: sorted.slice(skip, skip + input.pageSize),
        totalCount: sorted.length,
        tabCounts,
      };
    }

    const [items, totalCount, tabCounts] = await Promise.all([
      prisma.user.findMany({
        where,
        select: buildRelationSelect(coordinatorId),
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
        skip,
        take: input.pageSize,
      }),
      prisma.user.count({ where }),
      getTabCounts(coordinatorId),
    ]);

    return { items, totalCount, tabCounts };
  };

  return {
    findMyVolunteers: (coordinatorId: number, input: VolunteerListInput) =>
      paginate(
        { AND: [buildBaseWhere(input), buildMyVolunteersScope(coordinatorId)] },
        coordinatorId,
        input,
      ),

    findAllVolunteers: (coordinatorId: number, input: VolunteerListInput) =>
      paginate(buildBaseWhere(input), coordinatorId, input),

    async isInMyVolunteers(coordinatorId: number, volunteerId: number) {
      const count = await prisma.user.count({
        where: {
          id: volunteerId,
          role: 'VOLUNTEER',
          ...buildMyVolunteersScope(coordinatorId),
        },
      });

      return count > 0;
    },

    async hasScheduleRelationship(coordinatorId: number, volunteerId: number) {
      const count = await prisma.user.count({
        where: {
          id: volunteerId,
          role: 'VOLUNTEER',
          ...buildScheduleRelationshipScope(coordinatorId),
        },
      });

      return count > 0;
    },

    findVolunteerById: (volunteerId: number, coordinatorId: number) =>
      prisma.user.findFirst({
        where: { id: volunteerId, role: 'VOLUNTEER' },
        select: buildRelationSelect(coordinatorId),
      }),

    hasActivePrivateProfileSchedule: async (volunteerId: number, coordinatorId: number) => {
      const count = await prisma.schedule.count({
        where: {
          volunteerId,
          isAssigned: true,
          shift: {
            event: {
              coordinatorId,
              status: { in: PRIVATE_PROFILE_EVENT_STATUSES },
            },
          },
        },
      });
      return count > 0;
    },

    getFilterOptions: async () => {
      const [locationsRaw, skills] = await Promise.all([
        prisma.user.findMany({
          where: { role: 'VOLUNTEER', location: { not: null } },
          select: { location: true },
        }),
        prisma.skill.findMany({
          select: { id: true, skillName: true },
          orderBy: { skillName: 'asc' },
        }),
      ]);

      const locations = Array.from(
        new Map(
          locationsRaw
            .map((r) => r.location?.trim())
            .filter((loc): loc is string => Boolean(loc))
            .map((loc) => [loc.toLowerCase(), loc]),
        ).values(),
      ).sort((a, b) => a.localeCompare(b));

      return {
        locations,
        skills: skills.map((s) => ({ id: s.id, name: s.skillName })),
      };
    },
  };
}
