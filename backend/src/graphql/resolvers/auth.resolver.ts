import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { z } from 'zod';
import { Resolvers, UserRole } from '../../generated/resolver-types.js';
import { badUserInput, conflict, notFound, unauthenticated } from '../../lib/errors.js';
import { parseInput } from '../../lib/validation.js';
// Nếu project đã có mailer service (VD: sendVerificationEmail, sendResetPasswordEmail), import ở đây:
// import { sendResetPasswordEmail, sendVerificationEmail } from '../../lib/mailer.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const APP_URL = process.env.APP_URL || 'http://localhost:5173';
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ
const RESET_PASSWORD_TTL_MS = 60 * 60 * 1000; // 1 giờ

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required.').max(254).toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  fullName: z.string().trim().min(1, 'Full name is required.').max(100),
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
      const rawVerifyToken = generateRawToken();
      const hashedVerifyToken = hashToken(rawVerifyToken);
      const emailVerifyExpiresAt = new Date(Date.now() + EMAIL_VERIFY_TTL_MS);

      const user = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          fullName,
          role: PrismaUserRole.VOLUNTEER,
          isEmailVerified: false,
          emailVerifyToken: hashedVerifyToken,
          emailVerifyExpiresAt,
        },
      });

      const verifyUrl = `${APP_URL}/verify-email?token=${rawVerifyToken}`;
      // Thay bằng hàm gửi mail SMTP của project nếu đã có:
      // await sendVerificationEmail({ to: user.email, fullName: user.fullName, verifyUrl });
      if (process.env.NODE_ENV !== 'test') {
        console.info(`[Auth] Verify email link for ${user.email}: ${verifyUrl}`);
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

      const resetUrl = `${APP_URL}/reset-password?token=${rawResetToken}`;
      // Thay bằng hàm gửi mail SMTP của project nếu đã có:
      // await sendResetPasswordEmail({ to: user.email, fullName: user.fullName, resetUrl });
      if (process.env.NODE_ENV !== 'test') {
        console.info(`[Auth] Reset password link for ${user.email}: ${resetUrl}`);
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
