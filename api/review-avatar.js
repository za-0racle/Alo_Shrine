import { createClient } from '@supabase/supabase-js';

// Never accept a storage path from the caller; the RPC resolves only approved reviews.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const id = req.query?.id;
  if (typeof id !== 'string' || !/^[1-9]\d{0,15}$/.test(id)) return res.status(400).json({ error: 'Invalid review.' });
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return res.status(503).json({ error: 'Photo service is unavailable.' });
  try {
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: path, error } = await client.rpc('approved_review_avatar', { p_review_id: id });
    if (error) throw error;
    if (!path || !/^reviews\/[0-9a-f-]{36}\.webp$/.test(path)) return res.status(404).json({ error: 'Photo not found.' });
    const signed = await client.storage.from('review-avatars').createSignedUrl(path, 60);
    if (signed.error || !signed.data?.signedUrl) throw signed.error || new Error('No signed URL');
    res.setHeader('Location', signed.data.signedUrl);
    return res.status(302).end();
  } catch { return res.status(503).json({ error: 'Photo service is unavailable.' }); }
}
