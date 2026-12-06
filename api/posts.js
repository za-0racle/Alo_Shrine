import { database, respondError } from './_lib/database.js';
import { postSlugSchema } from './_lib/validation.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    const sql = database();
    const slug = req.query?.slug;
    if (slug !== undefined) {
      if (!postSlugSchema.safeParse(slug).success) {
        return res.status(400).json({ error: 'Invalid post slug.' });
      }
      const rows = await sql`SELECT slug, title, excerpt, body, category, published_at FROM alo_site.posts WHERE slug = ${slug} AND status = 'published' AND published_at <= now() LIMIT 1`;
      return rows.length ? res.status(200).json({ post: rows[0] }) : res.status(404).json({ error: 'Post not found.' });
    }
    const posts = await sql`SELECT slug, title, excerpt, category, published_at FROM alo_site.posts WHERE status = 'published' AND published_at <= now() ORDER BY published_at DESC, id DESC LIMIT 50`;
    return res.status(200).json({ posts });
  } catch (error) { return respondError(res, error); }
}
