import { supabaseClient } from './_lib/supabase.js';
import { postSlugSchema } from './_lib/validation.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const slug = req.query?.slug;
  if (slug !== undefined && !postSlugSchema.safeParse(slug).success) return res.status(400).json({ error: 'Invalid post slug.' });
  try {
    const client = supabaseClient();
    if (slug !== undefined) {
      const { data, error } = await client.from('published_posts').select('slug,title,excerpt,body,category,published_at').eq('slug', slug).maybeSingle();
      if (error) throw error;
      return data ? res.status(200).json({ post: data }) : res.status(404).json({ error: 'Post not found.' });
    }
    const { data, error } = await client.from('published_posts').select('slug,title,excerpt,category,published_at').order('published_at', { ascending: false }).limit(50);
    if (error) throw error;
    return res.status(200).json({ posts: data });
  } catch { console.error('Posts service failed'); return res.status(503).json({ error: 'The service is temporarily unavailable.' }); }
}
