import { supabaseClient } from './supabase.js';
export async function authorizeAdmin(req, res) {
  const token = /^Bearer ([^\s]+)$/.exec(req.headers.authorization || '')?.[1];
  if (!token) { res.status(401).json({ error: 'Sign in required.' }); return null; }
  try {
    const client = supabaseClient(token);
    const { data: { user }, error } = await client.auth.getUser(token);
    if (error || !user) { res.status(401).json({ error: 'Invalid or expired session.' }); return null; }
    const result = await client.rpc('is_site_admin');
    if (result.error) { res.status(503).json({ error: 'Admin authorization is unavailable.' }); return null; }
    if (result.data !== true) { res.status(403).json({ error: 'Administrator access required.' }); return null; }
    return user;
  } catch { res.status(503).json({ error: 'Admin authorization is unavailable.' }); return null; }
}
