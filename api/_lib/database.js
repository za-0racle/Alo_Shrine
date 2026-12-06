import { neon } from '@neondatabase/serverless';

export function database() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
  return neon(process.env.DATABASE_URL);
}

export function respondError(res, error) {
  console.error('Backend request failed:', error.message);
  return res.status(503).json({ error: 'The service is temporarily unavailable.' });
}
