import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  BACKEND_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
});

const result = envSchema.safeParse(process.env);
if (!result.success) {
  console.error('Invalid backend environment:', result.error.flatten().fieldErrors);
  throw new Error('Backend environment validation failed. Check the required variables in .env.');
}

export const env = result.data;
