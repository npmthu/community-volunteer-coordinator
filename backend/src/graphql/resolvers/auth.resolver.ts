import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma, UserRole as PrismaUserRole } from '@prisma/client';
import { Resolvers, UserRole } from '../../generated/resolver-types.js';
import {
  generateAuthToken,
  hashAuthToken,
  sendResetPasswordEmail,
  sendVerificationEmail,
} from '../../lib/mailer.js';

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
      const normalizedEmail = email.trim().toLowerCase();
      const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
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
      const normalizedEmail = email.trim().toLowerCase();
      const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (existingUser) {
        throw new Error('Email already in use');
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const { rawToken, hashedToken } = generateAuthToken();
      const emailVerifyExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 giờ

      const data: Prisma.UserCreateInput = {
        email: normalizedEmail,
        password: hashedPassword,
        fullName,
        role: toPrismaRole(role),
        isEmailVerified: false,
        emailVerifyToken: hashedToken,
        emailVerifyExpiresAt,
      };
      const user = await prisma.user.create({ data });

      await sendVerificationEmail(user.email, rawToken);

      return {
        ...user,
        role: user.role as UserRole,
      };
    },

    verifyEmail: async (_parent, { token }, { prisma }) => {
      const hashedToken = hashAuthToken(token);

      const user = await prisma.user.findFirst({
        where: {
          emailVerifyToken: hashedToken,
          emailVerifyExpiresAt: { gt: new Date() },
        },
      });

      if (!user) {
        throw new Error('Verification token is invalid or expired');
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

    forgotPassword: async (_parent, { email }, { prisma }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      // Trả về true kể cả khi không tìm thấy email để tránh dò tài khoản
      if (!user) {
        return true;
      }

      const { rawToken, hashedToken } = generateAuthToken();
      const resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 phút

      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: hashedToken,
          resetPasswordExpires,
        },
      });

      await sendResetPasswordEmail(user.email, rawToken);
      return true;
    },

    resetPassword: async (_parent, { token, newPassword }, { prisma }) => {
      if (newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      const hashedToken = hashAuthToken(token);
      const user = await prisma.user.findFirst({
        where: {
          resetPasswordToken: hashedToken,
          resetPasswordExpires: { gt: new Date() },
        },
      });

      if (!user) {
        throw new Error('Reset token is invalid or expired');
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
  },
};
