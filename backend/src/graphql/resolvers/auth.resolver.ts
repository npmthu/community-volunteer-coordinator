import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole as PrismaUserRole, UserStatus } from '@prisma/client';
import { z } from 'zod';
import { Resolvers, UserRole } from '../../generated/resolver-types.js';
import { badUserInput, conflict, notFound, unauthenticated } from '../../lib/errors.js';
import { verifyGoogleIdToken } from '../../lib/google-auth.js';
import { parseInput } from '../../lib/validation.js';
import { sendResetPasswordEmail, sendVerificationEmail } from '../../lib/mailer.js';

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
      if (user.status !== UserStatus.ACTIVE) {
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
            isEmailVerified: true,
          },
        });
      } else {
        if (user.status !== UserStatus.ACTIVE) {
          throw unauthenticated('Account is inactive');
        }

        if (!user.isEmailVerified || user.emailVerifyToken) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: {
              isEmailVerified: true,
              emailVerifyToken: null,
              emailVerifyExpiresAt: null,
            },
          });
        }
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
  },
};
