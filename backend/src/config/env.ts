import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),

  BACKEND_PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),

  CANCEL_DEADLINE_HOURS: z.coerce.number().finite().min(0).default(24),

  SMTP_HOST: z.string().default('smtp.gmail.com'),

  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),

  SMTP_USER: z.string().email(),

  SMTP_PASS: z.string().min(1),

  MAIL_FROM: z.string().default('Community Volunteer Coordinator <ngminhthu3001@gmail.com>'),

  APP_URL: z.string().url().default('http://localhost:5173'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid backend environment:', result.error.flatten().fieldErrors);

  throw new Error('Backend environment validation failed. Check the required variables in .env.');
}

export const env = result.data;
