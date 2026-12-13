import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma, UserRole as PrismaUserRole } from '@prisma/client';
import { Resolvers, UserRole } from '../../generated/resolver-types.js';

function toPrismaRole(role?: UserRole | null): PrismaUserRole {
  return role === UserRole.Coordinator ? PrismaUserRole.COORDINATOR : PrismaUserRole.VOLUNTEER;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export const authResolver: Resolvers = {
  Query: {
    me: async (_parent, _args, { prisma, currentUser }) => {
      if (!currentUser) {
        throw new Error('Unauthorized');
      }

      const foundUser = await prisma.user.findUnique({
        where: { id: currentUser.userId },
      });

      if (!foundUser) {
        throw new Error('User not found');
      }

      return {
        ...foundUser,
        role: foundUser.role as UserRole,
      };
    },
  },

  Mutation: {
    login: async (_parent, { email, password }, { prisma }) => {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        throw new Error('Invalid email or password');
      }
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        throw new Error('Invalid email or password');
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

    register: async (_parent, { email, password, fullName, role }, { prisma }) => {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new Error('Email already in use');
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const data: Prisma.UserCreateInput = {
        email,
        password: hashedPassword,
        fullName,
        role: toPrismaRole(role),
      };
      const user = await prisma.user.create({ data });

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
