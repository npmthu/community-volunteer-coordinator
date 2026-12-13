import crypto from 'node:crypto';

export function generateAuthToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  return { rawToken, hashedToken };
}

export function hashAuthToken(rawToken: string) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function sendVerificationEmail(email: string, rawToken: string) {
  const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
  const verifyUrl = `${frontendUrl}/verify-email?token=${rawToken}`;

  // TODO: Thay bằng nodemailer transport khi cấu hình SMTP
  console.log(`[Verify Email] To: ${email} | Link: ${verifyUrl}`);
}

export async function sendResetPasswordEmail(email: string, rawToken: string) {
  const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
  const resetUrl = `${frontendUrl}/reset-password?token=${rawToken}`;

  // TODO: Thay bằng nodemailer transport khi cấu hình SMTP
  console.log(`[Reset Password] To: ${email} | Link: ${resetUrl}`);
}
