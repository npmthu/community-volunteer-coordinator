import type { PrismaClient } from '@prisma/client';

const profileSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  gender: true,
  dateOfBirth: true,
  location: true,
  isAvailable: true,
  isEmailVerified: true,
  joinedDate: true,
  volunteerSkills: {
    select: {
      skill: {
        select: { id: true, skillName: true },
      },
    },
  },
} as const;

export class UserProfileRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(userId: number) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: profileSelect,
    });
  }

  async updateProfile(
    userId: number,
    data: {
      fullName?: string;
      phone?: string | null;
      gender?: 'FEMALE' | 'MALE' | 'OTHER' | null;
      dateOfBirth?: Date | null;
      location?: string | null;
      isAvailable?: boolean | null;
      skillIds?: number[];
    },
  ) {
    const { skillIds, ...scalarFields } = data;

    return this.prisma.$transaction(async (tx) => {
      if (skillIds !== undefined) {
        await tx.volunteerSkill.deleteMany({ where: { volunteerId: userId } });
        if (skillIds.length > 0) {
          await tx.volunteerSkill.createMany({
            data: skillIds.map((skillId) => ({ volunteerId: userId, skillId })),
            skipDuplicates: true,
          });
        }
      }

      return tx.user.update({
        where: { id: userId },
        data: scalarFields,
        select: profileSelect,
      });
    });
  }

  deactivateProfile(userId: number) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { status: 'INACTIVE' },
      select: profileSelect,
    });
  }
}
