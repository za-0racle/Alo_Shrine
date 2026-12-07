import { supabaseClient } from './_lib/supabase.js';
import { postSlugSchema } from './_lib/validation.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const { page = '1', category = '', tag = '', q = '', sort = 'newest' } = req.query || {};
  if (typeof page !== 'string' || !/^[1-9]\d{0,3}$/.test(page) || typeof q !== 'string' || q.length > 100 || !['newest', 'oldest'].includes(sort) || (category && !postSlugSchema.safeParse(category).success) || (tag && !postSlugSchema.safeParse(tag).success)) return res.status(400).json({ error: 'Invalid filters.' });
  try {
    const client = supabaseClient();
    let query = client.from('published_posts').select('id,slug,title,excerpt,category,category_slug,published_at,featured,reading_time,cover_image_url,cover_image_alt,author_name,tags').order('published_at', { ascending: sort === 'oldest' });
    if (category) query = query.eq('category_slug', category);
    if (tag) query = query.contains('tags', [{ slug: tag }]);
    if (q.trim()) query = query.ilike('title', `%${q.trim().replace(/[%_\\]/g, '\\$&')}%`);
    const start = (Number(page) - 1) * 9;
    const [posts, categories] = await Promise.all([query.range(start, start + 9), client.from('blog_categories').select('name,slug,sort_order').order('sort_order')]);
    if (posts.error || categories.error) throw posts.error || categories.error;
    return res.status(200).json({ posts: posts.data.slice(0, 9), hasMore: posts.data.length > 9, categories: categories.data });
  } catch { return res.status(503).json({ error: 'Articles are temporarily unavailable.' }); }
}
