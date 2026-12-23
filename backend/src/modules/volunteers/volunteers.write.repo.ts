import { Prisma, type EventStatus, type PrismaClient, type UserGender } from '@prisma/client';
import { badUserInput, conflict, notFound } from '../../lib/errors.js';

const ACTIVE_SCHEDULE_STATUSES: EventStatus[] = ['UPCOMING', 'IN_PROGRESS', 'COMPLETED'];

export interface CreateVolunteerRecordInput {
  fullName: string;
  email: string;
  passwordHash: string;
  phone?: string | null;
  dateOfBirth?: Date | null;
  gender?: UserGender | null;
  location?: string | null;
  skillIds: number[];
  emailVerifyTokenHash: string;
  emailVerifyExpiresAt: Date;
  coordinatorId: number;
}

export function createVolunteersWriteRepository(prisma: PrismaClient) {
  return {
    async findUserByEmail(email: string) {
      return prisma.user.findUnique({
        where: { email },
        select: { id: true, role: true },
      });
    },

    async countExistingSkills(skillIds: number[]) {
      if (skillIds.length === 0) return 0;
      return prisma.skill.count({
        where: { id: { in: skillIds } },
      });
    },

    async findTargetUser(volunteerId: number) {
      return prisma.user.findUnique({
        where: { id: volunteerId },
        select: { id: true, role: true, status: true },
      });
    },

    async createVolunteerWithRelationship(data: CreateVolunteerRecordInput) {
      try {
        return await prisma.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              fullName: data.fullName,
              email: data.email,
              password: data.passwordHash,
              role: 'VOLUNTEER',
              status: 'ACTIVE',
              phone: data.phone ?? null,
              dateOfBirth: data.dateOfBirth ?? null,
              gender: data.gender ?? null,
              location: data.location ?? null,
              isEmailVerified: false,
              emailVerifyToken: data.emailVerifyTokenHash,
              emailVerifyExpiresAt: data.emailVerifyExpiresAt,
            },
            select: { id: true, email: true, fullName: true },
          });

          if (data.skillIds.length > 0) {
            await tx.volunteerSkill.createMany({
              data: data.skillIds.map((skillId) => ({
                volunteerId: user.id,
                skillId,
              })),
              skipDuplicates: true,
            });
          }

          await tx.coordinatorVolunteer.create({
            data: {
              coordinatorId: data.coordinatorId,
              volunteerId: user.id,
            },
          });

          return user;
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw conflict('Email already exists in the system.', 'EMAIL_ALREADY_EXISTS');
        }
        throw error;
      }
    },

    async addDirectRelationship(coordinatorId: number, volunteerId: number) {
      try {
        await prisma.coordinatorVolunteer.create({
          data: { coordinatorId, volunteerId },
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === 'P2002') {
            throw conflict('Volunteer is already in your managed list.', 'RELATIONSHIP_EXISTS');
          }
          if (error.code === 'P2003') {
            throw notFound('Volunteer not found.');
          }
        }
        throw error;
      }
    },

    async removeDirectRelationship(coordinatorId: number, volunteerId: number) {
      const deleted = await prisma.coordinatorVolunteer.deleteMany({
        where: { coordinatorId, volunteerId },
      });

      if (deleted.count === 0) {
        throw badUserInput('Direct relationship does not exist for this volunteer.');
      }

      const remainingScheduleCount = await prisma.schedule.count({
        where: {
          volunteerId,
          isAssigned: true,
          shift: {
            event: {
              coordinatorId,
              status: { in: ACTIVE_SCHEDULE_STATUSES },
            },
          },
        },
      });

      return { stillInMyVolunteers: remainingScheduleCount > 0 };
    },
  };
}
