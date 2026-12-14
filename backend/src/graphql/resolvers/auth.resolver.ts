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
  },
};
