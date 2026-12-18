import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole as PrismaUserRole, UserStatus } from '@prisma/client';
import { z } from 'zod';
import { Resolvers, UserRole } from '../../generated/resolver-types.js';
import { badUserInput, conflict, forbidden, notFound, unauthenticated } from '../../lib/errors.js';
import { verifyGoogleIdToken } from '../../lib/google-auth.js';
import { parseInput } from '../../lib/validation.js';
import { sendResetPasswordEmail, sendVerificationEmail } from '../../lib/mailer.js';
import { mapVolunteerSkills } from '../../modules/volunteers/volunteers.service.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ
const RESET_PASSWORD_TTL_MS = 60 * 60 * 1000; // 1 giờ

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

const loginWithGoogleSchema = z.object({
  idToken: z.string().trim().min(1, 'Google ID token is required.'),
  role: z.nativeEnum(PrismaUserRole).optional(),
});

const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required.').max(254).toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  fullName: z.string().trim().min(1, 'Full name is required.').max(100),
  role: z.enum(['COORDINATOR', 'VOLUNTEER']),
});

const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.').max(100),
  email: z.string().trim().email('Valid email is required.').max(254).toLowerCase(),
  phone: z.string().max(20).nullable().optional(),
  avatarUrl: z.string().trim().url().max(2048).nullable().optional(),
});

const volunteerSkillsSchema = z.object({
  skillIds: z.array(z.number().int().positive()).max(500),
});

const tokenSchema = z.object({
  token: z.string().trim().min(1, 'Token is required.'),
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required.').max(254).toLowerCase(),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Token is required.'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});

function signAuthToken(user: { id: number; role: PrismaUserRole; email: string }): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn'];
  return jwt.sign(
    {
      userId: user.id,
      role: user.role,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn },
  );
}

function generateRawToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export const authResolver: Resolvers = {
  Query: {
    availableVolunteerSkills: async (_parent, _args, { prisma, currentUser }) => {
      if (!currentUser) throw unauthenticated('Unauthorized');
      if (currentUser.role !== 'VOLUNTEER') return [];
      const skills = await prisma.skill.findMany({
        select: { id: true, skillName: true },
        orderBy: { skillName: 'asc' },
      });
      return skills.map(({ id, skillName }) => ({ id, name: skillName }));
    },
    myVolunteerSkills: async (_parent, _args, { prisma, currentUser }) => {
      if (!currentUser) throw unauthenticated('Unauthorized');
      if (currentUser.role !== 'VOLUNTEER') return [];

      const user = await prisma.user.findUnique({
        where: { id: currentUser.userId },
        select: {
          volunteerSkills: {
            select: { skill: { select: { id: true, skillName: true } } },
          },
        },
      });

      return user ? mapVolunteerSkills(user.volunteerSkills) : [];
    },
    me: async (_parent, _args, { prisma, currentUser }) => {
      if (!currentUser) {
        throw unauthenticated('Unauthorized');
      }

      const foundUser = await prisma.user.findUnique({
        where: { id: currentUser.userId },
      });

      if (!foundUser) {
        throw notFound('User not found');
      }

      return {
        ...foundUser,
        role: foundUser.role as UserRole,
      };
    },
  },

  Mutation: {
    updateMyVolunteerSkills: async (_parent, args, { prisma, currentUser }) => {
      if (!currentUser) throw unauthenticated('Unauthorized');
      if (currentUser.role !== 'VOLUNTEER') throw forbidden('Only volunteers can update skills.');

      const { skillIds } = parseInput(
        volunteerSkillsSchema,
        args,
        'Invalid volunteer skills input.',
      );
      const uniqueSkillIds = [...new Set(skillIds)];
      const catalogSkills = await prisma.skill.findMany({
        where: { id: { in: uniqueSkillIds } },
        select: { id: true, skillName: true },
      });
      if (catalogSkills.length !== uniqueSkillIds.length) {
        throw badUserInput('One or more selected skills are unavailable.');
      }

      await prisma.$transaction(async (transaction) => {
        await transaction.volunteerSkill.deleteMany({ where: { volunteerId: currentUser.userId } });
        if (uniqueSkillIds.length) {
          await transaction.volunteerSkill.createMany({
            data: uniqueSkillIds.map((skillId) => ({ volunteerId: currentUser.userId, skillId })),
          });
        }
      });
      return true;
    },
    login: async (_parent, args, { prisma }) => {
      const { email, password } = parseInput(loginSchema, args, 'Invalid login input.');
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        throw unauthenticated('Invalid email or password');
      }
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        throw unauthenticated('Invalid email or password');
      }

      const token = signAuthToken(user);
      return {
        token,
        user: {
          ...user,
          role: user.role as UserRole,
        },
      };
    },

    loginWithGoogle: async (_parent, args, { prisma }) => {
      const { idToken, role } = parseInput(
        loginWithGoogleSchema,
        args,
        'Invalid Google login input.',
      );
      const googleProfile = await verifyGoogleIdToken(idToken);

      let user = await prisma.user.findUnique({
        where: { email: googleProfile.email },
      });

      if (!user) {
        const randomSecret = crypto.randomBytes(32).toString('hex');
        const passwordHash = await bcrypt.hash(randomSecret, 10);
        const assignedRole = role ?? PrismaUserRole.VOLUNTEER;

        user = await prisma.user.create({
          data: {
            email: googleProfile.email,
            password: passwordHash,
            fullName: googleProfile.fullName,
            role: assignedRole,
            isAvailable: assignedRole === PrismaUserRole.VOLUNTEER ? true : null,
          },
        });
      } else if (user.status !== UserStatus.ACTIVE) {
        throw unauthenticated('Account is inactive');
      }

      const token = signAuthToken(user);
      return {
        token,
        user: {
          ...user,
          role: user.role as UserRole,
        },
      };
    },

    register: async (_parent, args, { prisma }) => {
      const { email, password, fullName, role } = parseInput(
        registerSchema,
        args,
        'Invalid registration input.',
      );

      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        throw conflict('Email already in use');
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const rawVerifyToken = generateRawToken();
      const hashedVerifyToken = hashToken(rawVerifyToken);
      const emailVerifyExpiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS);

      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          fullName,
          role: role as PrismaUserRole,
          isEmailVerified: false,
          emailVerifyToken: hashedVerifyToken,
          emailVerifyExpiresAt,
        },
      });

      if (process.env.NODE_ENV !== 'test') {
        await sendVerificationEmail(user.email, rawVerifyToken, user.fullName);
      }

      return {
        ...user,
        role: user.role as UserRole,
      };
    },

    verifyEmail: async (_parent, args, { prisma }) => {
      const { token } = parseInput(tokenSchema, args, 'Invalid verification token.');
      const hashedToken = hashToken(token);

      const user = await prisma.user.findUnique({
        where: { emailVerifyToken: hashedToken },
      });

      if (!user || !user.emailVerifyExpiresAt || user.emailVerifyExpiresAt <= new Date()) {
        throw badUserInput('Verification token is invalid or has expired.');
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          isEmailVerified: true,
          emailVerifyToken: null,
          emailVerifyExpiresAt: null,
        },
      });

      return true;
    },

    forgotPassword: async (_parent, args, { prisma }) => {
      const { email } = parseInput(forgotPasswordSchema, args, 'Invalid email input.');
      const user = await prisma.user.findUnique({ where: { email } });

      // Luôn trả về true để tránh lộ thông tin email có tồn tại trong hệ thống hay không
      if (!user) {
        return true;
      }

      const rawResetToken = generateRawToken();
      const hashedResetToken = hashToken(rawResetToken);
      const resetPasswordExpires = new Date(Date.now() + RESET_PASSWORD_TTL_MS);

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: hashedResetToken,
          resetPasswordExpires,
        },
      });

      if (process.env.NODE_ENV !== 'test') {
        await sendResetPasswordEmail(user.email, rawResetToken, user.fullName);
      }

      return true;
    },

    resetPassword: async (_parent, args, { prisma }) => {
      const { token, newPassword } = parseInput(
        resetPasswordSchema,
        args,
        'Invalid password reset input.',
      );
      const hashedToken = hashToken(token);

      const user = await prisma.user.findUnique({
        where: { resetPasswordToken: hashedToken },
      });

      if (!user || !user.resetPasswordExpires || user.resetPasswordExpires <= new Date()) {
        throw badUserInput('Password reset token is invalid or has expired.');
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);

      await prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      });

      return true;
    },

    logout: async () => {
      return true;
    },

    deleteMyAccount: async (_parent, _args, { prisma, currentUser }) => {
      if (!currentUser) throw unauthenticated('Unauthorized');

      await prisma.$transaction(
        async (transaction) => {
          const userId = currentUser.userId;
          const [user, events, schedules, skills] = await Promise.all([
            transaction.user.findUnique({ where: { id: userId }, select: { id: true } }),
            transaction.event.count({ where: { coordinatorId: userId } }),
            transaction.schedule.count({ where: { volunteerId: userId } }),
            transaction.volunteerSkill.count({ where: { volunteerId: userId } }),
          ]);
          if (!user) throw notFound('User not found');
          if (events || schedules || skills) {
            throw conflict('Account has related records and cannot be deleted.');
          }

          await transaction.user.delete({ where: { id: userId } });
        },
        { isolationLevel: 'Serializable' },
      );
      return true;
    },

    updateMyProfile: async (_parent, args, { prisma, currentUser }) => {
      if (!currentUser) throw unauthenticated('Unauthorized');
      const input = parseInput(profileSchema, args, 'Invalid profile input.');
      const existing = await prisma.user.findUnique({ where: { id: currentUser.userId } });
      if (!existing) throw notFound('User not found');
      const emailOwner = await prisma.user.findUnique({ where: { email: input.email } });
      if (emailOwner && emailOwner.id !== existing.id) throw conflict('Email already in use');

      const user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName: input.fullName,
          email: input.email,
          phone: input.phone || null,
          avatarUrl: input.avatarUrl || null,
        },
      });
      return { ...user, role: user.role as UserRole };
    },
  },
};
