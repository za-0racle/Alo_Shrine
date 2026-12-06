import { neon } from '@neondatabase/serverless';
import { runtimeDatabaseUrl } from './environment.js';

export function database() {
  return neon(runtimeDatabaseUrl());
}

export function respondError(res, error) {
  console.error('Backend request failed');
  return res.status(503).json({ error: 'The service is temporarily unavailable.' });
}
