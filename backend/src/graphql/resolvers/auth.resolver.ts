import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { z } from 'zod';
import { Resolvers, UserRole } from '../../generated/resolver-types.js';
import { conflict, notFound, unauthenticated } from '../../lib/errors.js';
import { parseInput } from '../../lib/validation.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required.').max(254).toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  fullName: z.string().trim().min(1, 'Full name is required.').max(100),
});

const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required.').max(100),
  email: z.string().trim().email('Valid email is required.').max(254).toLowerCase(),
  phone: z.string().max(20).nullable().optional(),
  avatarUrl: z.string().trim().url().max(2048).nullable().optional(),
});

export const authResolver: Resolvers = {
  Query: {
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

      const expiresIn = (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn'];

      const token = jwt.sign(
        {
          userId: user.id,
          role: user.role,
          email: user.email,
        },
        JWT_SECRET,
        { expiresIn },
      );
      return { token };
    },

    register: async (_parent, args, { prisma }) => {
      const { email, password, fullName } = parseInput(
        registerSchema,
        args,
        'Invalid registration input.',
      );
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        throw conflict('Email already in use');
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          fullName,
          role: PrismaUserRole.VOLUNTEER,
        },
      });

      return {
        ...user,
        role: user.role as UserRole,
      };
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
