import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createVolunteersRepository } from './volunteers.repository.js';
import { createVolunteersService } from './volunteers.service.js';

function makeVolunteerRecord() {
  return {
    id: 5,
    fullName: 'Avery Volunteer',
    email: 'volunteer1@example.com',
    phone: '0900000001',
    status: 'ACTIVE' as const,
    location: 'Thu Duc',
    gender: 'OTHER' as const,
    isAvailable: true,
    joinedDate: new Date('2026-11-01T00:00:00.000Z'),
    volunteerSkills: [
      { skill: { id: 3, skillName: 'Teamwork' } },
      { skill: { id: 1, skillName: 'Communication' } },
    ],
  };
}

describe('volunteers directory search', () => {
  it('defaults to ACTIVE volunteers and applies all filters in repository', async () => {
    const findMany = vi.fn().mockResolvedValue([makeVolunteerRecord()]);
    const count = vi.fn().mockResolvedValue(1);
    const prisma = { user: { findMany, count } } as unknown as PrismaClient;

    const repo = createVolunteersRepository(prisma);
    await repo.list({
      page: 1,
      limit: 20,
      sortField: 'FULL_NAME',
      sortDirection: 'ASC',
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { role: 'VOLUNTEER', status: 'ACTIVE' },
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
        skip: 0,
        take: 20,
      }),
    );

    await repo.list({
      search: 'avery',
      status: 'INACTIVE',
      isAvailable: false,
      location: 'Thu Duc',
      gender: 'OTHER',
      skillId: 3,
      page: 2,
      limit: 10,
      sortField: 'JOINED_DATE',
      sortDirection: 'DESC',
    });

    expect(findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          role: 'VOLUNTEER',
          status: 'INACTIVE',
          isAvailable: false,
          gender: 'OTHER',
          location: { contains: 'Thu Duc', mode: 'insensitive' },
          volunteerSkills: { some: { skillId: 3 } },
          OR: [
            { fullName: { contains: 'avery', mode: 'insensitive' } },
            { email: { contains: 'avery', mode: 'insensitive' } },
          ],
        },
        orderBy: [{ joinedDate: 'desc' }, { id: 'asc' }],
        skip: 10,
        take: 10,
      }),
    );
  });

  it('formats skills alphabetically, computes pagination, and validates bounds', async () => {
    const findMany = vi.fn().mockResolvedValue([makeVolunteerRecord()]);
    const count = vi.fn().mockResolvedValue(25);
    const prisma = { user: { findMany, count } } as unknown as PrismaClient;
    const service = createVolunteersService(prisma);

    const result = await service.list({
      filter: { search: '   ', location: '  ' },
      page: { page: 1, limit: 20 },
    });

    expect(result.hasMore).toBe(true);
    expect(result.items[0]).toMatchObject({
      id: 5,
      joinedDate: '2026-11-01',
      skills: [
        { id: 1, name: 'Communication' },
        { id: 3, name: 'Teamwork' },
      ],
    });

    await expect(service.list({ page: { page: 1, limit: 101 } })).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });
    await expect(service.list({ page: { page: 0, limit: 20 } })).rejects.toMatchObject({
      extensions: { code: 'BAD_USER_INPUT' },
    });
  });
});
