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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
  const trimmedName = fullName.trim();
  const safeName = escapeHtml(trimmedName);

  await getTransporter().sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: 'Verify your email',
    text: `Hello ${trimmedName}, verify your email here: ${verifyUrl}`,
    html: `
      <h2>Hello ${safeName}</h2>
      <p>Please verify your email by clicking the link below:</p>
      <p><a href="${verifyUrl}">Verify email</a></p>
    `,
  });
}

export async function sendResetPasswordEmail(email: string, rawToken: string, fullName = '') {
  const resetUrl = `${env.APP_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const trimmedName = fullName.trim();
  const safeName = escapeHtml(trimmedName);

  await getTransporter().sendMail({
    from: env.MAIL_FROM,
    to: email,
    subject: 'Reset your password',
    text: `Hello ${trimmedName}, reset your password here: ${resetUrl}`,
    html: `
      <h2>Hello ${safeName}</h2>
      <p>Please reset your password by clicking the link below:</p>
      <p><a href="${resetUrl}">Reset password</a></p>
    `,
  });
}

export interface SendNotificationEmailInput {
  to: string;
  fullName?: string;
  subject: string;
  message: string;
}

export async function sendNotificationEmail({
  to,
  fullName = '',
  subject,
  message,
}: SendNotificationEmailInput) {
  const trimmedName = fullName.trim();
  const safeName = escapeHtml(trimmedName);
  const greetingText = trimmedName ? `Hello ${trimmedName},` : 'Hello,';
  const greetingHtml = trimmedName ? `Hello ${safeName},` : 'Hello,';
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br />');

  await getTransporter().sendMail({
    from: env.MAIL_FROM,
    to,
    subject,
    text: `${greetingText}\n\n${message}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
        <p>${greetingHtml}</p>
        <p>${safeMessage}</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
        <p style="font-size: 12px; color: #6b7280;">CoordiNet Community Volunteer Coordinator</p>
      </div>
    `,
  });
}
