import { createClient } from '@supabase/supabase-js';
import { authorizeAdmin } from '../_lib/admin-auth.js';
import { supabaseClient } from '../_lib/supabase.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const user = await authorizeAdmin(req, res); if (!user) return;
  const id = req.body?.id;
  if (!Number.isSafeInteger(id) || id < 1) return res.status(400).json({ error: 'Invalid review.' });
  const token = /^Bearer ([^\s]+)$/.exec(req.headers.authorization)?.[1];
  const db = supabaseClient(token).schema('alo_site');
  try {
    const result = await db.from('reviews').select('id,avatar_path').eq('id', id).maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) return res.status(404).json({ error: 'Review not found.' });
    const path = result.data.avatar_path;
    if (path && (!/^reviews\/[0-9a-f-]{36}\.webp$/.test(path) || !process.env.SUPABASE_SECRET_KEY)) return res.status(503).json({ error: 'Photo cleanup is unavailable.' });
    const removed = await db.from('reviews').delete().eq('id', id).select('id');
    if (removed.error || removed.data.length !== 1) throw removed.error || new Error('Not deleted');
    if (path) {
      const service = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      const cleanup = await service.storage.from('review-avatars').remove([path]);
      if (cleanup.error) return res.status(200).json({ deleted: true, photoCleanup: false });
    }
    return res.status(200).json({ deleted: true, photoCleanup: true });
  } catch { return res.status(503).json({ error: 'Review deletion is temporarily unavailable.' }); }
}
