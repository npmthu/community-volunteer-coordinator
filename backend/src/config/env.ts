import 'dotenv/config';
import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.string().url(),

  BACKEND_PORT: z.coerce.number().int().min(1).max(65535).default(3000),

  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),

  CANCEL_DEADLINE_HOURS: z.coerce.number().finite().min(0).default(24),

  GOOGLE_CLIENT_ID: z.string().min(1).optional(),

  SMTP_HOST: z.string().default('smtp.gmail.com'),

  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),

  SMTP_USER: z.string().email().optional(),

  SMTP_PASS: z.string().min(1).optional(),

  MAIL_FROM: z.string().default('CoordiNet <ngminhthu3001@gmail.com>'),

  APP_URL: z.string().url().default('http://localhost:5173'),

  LLM_PROVIDER: z.string().min(1).default('gemini'),
  LLM_MODEL: z.string().min(1).default('fake-advisor-v1'),
  LLM_API_KEY: z.string().optional(),
  LLM_TIMEOUT_MS: z.coerce.number().int().min(100).max(120000).default(30000),
  ADVISOR_MODE: z.enum(['LIVE', 'DEMO_CACHE']).default('LIVE'),
  ADVISOR_SIGNING_SECRET: z.string().min(32).optional(),
  ADVISOR_LOG_PROMPTS: z.enum(['true', 'false']).default('false'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid backend environment:', result.error.flatten().fieldErrors);

  throw new Error('Backend environment validation failed. Check the required variables in .env.');
}

export const env = result.data;
