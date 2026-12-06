import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from backend/.env
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  apiPrefix: process.env.API_PREFIX || '/api/v1',
  databaseUrl: process.env.DATABASE_URL || '',
  // Session-mode connection (port 5432). Required for migrations and the
  // startup bootstrap because transaction pooling cannot hold advisory locks.
  directUrl: process.env.DIRECT_URL || process.env.DATABASE_URL || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  demoDbMode: parseInt(process.env.DEMO_DB_MODE || '1', 10),
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production' || process.env.VERCEL
      ? ''
      : 'tetravate-lms-dev-secret-change-in-production'),
  // Optional AI learning assistant (OpenAI-compatible chat completions API).
  // Leave AI_API_KEY empty to keep the assistant disabled; the learner UI
  // then shows an explicit unavailable state instead of generated answers.
  aiApiKey: process.env.AI_API_KEY || '',
  aiBaseUrl: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
  aiModel: process.env.AI_MODEL || 'gpt-4o-mini',
  aiTimeoutMs: parseInt(process.env.AI_TIMEOUT_MS || '30000', 10),
  version: '1.0.0',
};
