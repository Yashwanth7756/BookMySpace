import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000'),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required').default(
    process.env.NODE_ENV === 'test' ? 'mongodb://localhost:27017/bookmyspace_test' : ''
  ),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 chars').default(
    process.env.NODE_ENV === 'test' ? 'test_jwt_secret_at_least_32_characters_long' : ''
  ),
  JWT_EXPIRES_IN: z.string().default('7d'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_ORIGIN: z.string().default(process.env.CLIENT_URL || 'http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
