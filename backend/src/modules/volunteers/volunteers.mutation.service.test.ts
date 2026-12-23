import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { createVolunteersMutationService } from './volunteers.mutation.service.js';

const COORDINATOR_ID = 18;
const VOLUNTEER_ID = 5;

function setup() {
  const findUnique = vi.fn().mockResolvedValue({
    id: VOLUNTEER_ID,
    role: 'VOLUNTEER',
    status: 'ACTIVE',
  });

  const count = vi.fn().mockResolvedValue(0);
  const create = vi.fn().mockResolvedValue({});
  const deleteMany = vi.fn().mockResolvedValue({ count: 1 });
  const scheduleCount = vi.fn().mockResolvedValue(0);

  const prisma = {
    user: { findUnique, count },
    coordinatorVolunteer: { create, deleteMany },
    schedule: { count: scheduleCount },
  } as unknown as PrismaClient;

  const hashPassword = vi.fn().mockResolvedValue('hashed-password');
  const service = createVolunteersMutationService(prisma, hashPassword);

  return {
    service,
    findUnique,
    count,
    create,
    deleteMany,
    scheduleCount,
  };
}

describe('add existing volunteer', () => {
  it('adds an active volunteer outside My Volunteers', async () => {
    const { service, create, count } = setup();

    const result = await service.addExistingVolunteer(COORDINATOR_ID, VOLUNTEER_ID);

    expect(result).toMatchObject({
      success: true,
      volunteerId: VOLUNTEER_ID,
      stillInMyVolunteers: true,
    });

    expect(count).toHaveBeenCalledWith({
      where: {
        id: VOLUNTEER_ID,
        role: 'VOLUNTEER',
        OR: [
          { managingCoordinators: { some: { coordinatorId: COORDINATOR_ID } } },
          {
            schedules: {
              some: {
                isAssigned: true,
                shift: {
                  event: {
                    coordinatorId: COORDINATOR_ID,
                    status: { in: ['UPCOMING', 'IN_PROGRESS', 'COMPLETED'] },
                  },
                },
              },
            },
          },
        ],
      },
    });

    expect(create).toHaveBeenCalledWith({
      data: {
        coordinatorId: COORDINATOR_ID,
        volunteerId: VOLUNTEER_ID,
      },
    });
  });

  it('rejects an inactive volunteer', async () => {
    const { service, findUnique, create } = setup();

    findUnique.mockResolvedValue({
      id: VOLUNTEER_ID,
      role: 'VOLUNTEER',
      status: 'INACTIVE',
    });

    await expect(service.addExistingVolunteer(COORDINATOR_ID, VOLUNTEER_ID)).rejects.toThrow(
      'Only ACTIVE volunteers can be added.',
    );

    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a volunteer already in My Volunteers', async () => {
    const { service, count, create } = setup();
    count.mockResolvedValue(1);

    await expect(service.addExistingVolunteer(COORDINATOR_ID, VOLUNTEER_ID)).rejects.toThrow(
      'Volunteer is already in your managed list.',
    );

    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a non-existent volunteer', async () => {
    const { service, findUnique, create } = setup();
    findUnique.mockResolvedValue(null);

    await expect(service.addExistingVolunteer(COORDINATOR_ID, VOLUNTEER_ID)).rejects.toThrow(
      'Volunteer not found.',
    );

    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a user who is not a volunteer', async () => {
    const { service, findUnique, create } = setup();

    findUnique.mockResolvedValue({
      id: VOLUNTEER_ID,
      role: 'COORDINATOR',
      status: 'ACTIVE',
    });

    await expect(service.addExistingVolunteer(COORDINATOR_ID, VOLUNTEER_ID)).rejects.toThrow(
      'Selected user is not a volunteer.',
    );

    expect(create).not.toHaveBeenCalled();
  });
});

describe('remove volunteer', () => {
  it.each(['ACTIVE', 'INACTIVE'])(
    'removes a %s volunteer with only a direct relationship',
    async (status) => {
      const { service, findUnique, deleteMany } = setup();

      findUnique.mockResolvedValue({
        id: VOLUNTEER_ID,
        role: 'VOLUNTEER',
        status,
      });

      const result = await service.removeVolunteer(COORDINATOR_ID, VOLUNTEER_ID);

      expect(result).toMatchObject({
        success: true,
        stillInMyVolunteers: false,
      });

      expect(deleteMany).toHaveBeenCalledWith({
        where: {
          coordinatorId: COORDINATOR_ID,
          volunteerId: VOLUNTEER_ID,
        },
      });
    },
  );

  it('rejects removal when a valid schedule relationship exists', async () => {
    const { service, count, deleteMany } = setup();
    count.mockResolvedValue(1);

    await expect(service.removeVolunteer(COORDINATOR_ID, VOLUNTEER_ID)).rejects.toThrow(
      'Cannot remove a volunteer with existing valid schedule assignments.',
    );

    expect(deleteMany).not.toHaveBeenCalled();
  });

  it('rejects removal without a direct relationship', async () => {
    const { service, deleteMany } = setup();
    deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.removeVolunteer(COORDINATOR_ID, VOLUNTEER_ID)).rejects.toThrow(
      'Direct relationship does not exist for this volunteer.',
    );
  });

  it('rejects removal of a non-existent volunteer', async () => {
    const { service, findUnique, deleteMany } = setup();
    findUnique.mockResolvedValue(null);

    await expect(service.removeVolunteer(COORDINATOR_ID, VOLUNTEER_ID)).rejects.toThrow(
      'Volunteer not found.',
    );

    expect(deleteMany).not.toHaveBeenCalled();
  });
});
