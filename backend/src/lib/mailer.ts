import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter =
  env.SMTP_USER && env.SMTP_PASS
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
      })
    : null;

function getTransporter() {
  if (!transporter) {
    throw new Error('SMTP is not configured. Set SMTP_USER and SMTP_PASS.');
  }

  return transporter;
}

export function generateAuthToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  return { rawToken, hashedToken };
}

export function hashAuthToken(rawToken: string) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function sendVerificationEmail(email: string, rawToken: string, fullName = '') {
  const verifyUrl = `${env.APP_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;

  await getTransporter().sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: 'Verify your email',
    text: `Hello ${fullName}, verify your email here: ${verifyUrl}`,
    html: `
      <h2>Hello ${fullName}</h2>
      <p>Please verify your email by clicking the link below:</p>
      <p><a href="${verifyUrl}">Verify email</a></p>
    `,
  });
}

export async function sendResetPasswordEmail(email: string, rawToken: string, fullName = '') {
  const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;

  await getTransporter().sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: 'Reset your password',
    text: `Hello ${fullName}, reset your password here: ${resetUrl}`,
    html: `
      <h2>Hello ${fullName}</h2>
      <p>Please reset your password by clicking the link below:</p>
      <p><a href="${resetUrl}">Reset password</a></p>
    `,
  });
}
