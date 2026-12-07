import { createClient } from '@supabase/supabase-js';

// The endpoint returns only the project URL and publishable key, never a secret.
export async function createBrowserSupabase() {
  const response = await fetch('/api/auth-config', { cache: 'no-store' });
  if (!response.ok) throw new Error('Supabase is not configured');
  const { url, publishableKey } = await response.json();
  return createClient(url, publishableKey);
}
