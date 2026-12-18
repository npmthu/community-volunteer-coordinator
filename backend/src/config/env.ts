import 'dotenv/config';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  BACKEND_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  PUBLIC_API_URL: z
    .string()
    .url()
    .refine((value) => {
      const { protocol, username, password } = new URL(value);
      return ['http:', 'https:'].includes(protocol) && !username && !password;
    }, 'PUBLIC_API_URL must be an HTTP(S) URL without credentials.')
    .transform((value) => new URL(value).origin)
    .default(`http://localhost:${process.env.BACKEND_PORT ?? 3000}`),
  AVATAR_STORAGE_DIR: z
    .string()
    .trim()
    .min(1)
    .transform((value) => resolve(value))
    .default(resolve(fileURLToPath(new URL('../../uploads/', import.meta.url)))),
  CANCEL_DEADLINE_HOURS: z.coerce.number().finite().min(0).default(24),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
  SMTP_USER: z.string().email().optional(),
  SMTP_PASS: z.string().min(1).optional(),
  MAIL_FROM: z.string().default('CoordiNet <ngminhthu3001@gmail.com>'),
  APP_URL: z.string().url().default('http://localhost:5173'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid backend environment:', result.error.flatten().fieldErrors);

  throw new Error('Backend environment validation failed. Check the required variables in .env.');
}

export const env = result.data;
