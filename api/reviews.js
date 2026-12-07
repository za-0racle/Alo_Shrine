import { supabaseClient } from './_lib/supabase.js';

// The approved-only view deliberately excludes reviewer email and storage paths.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  const page = req.query?.page ?? '1';
  if (typeof page !== 'string' || !/^[1-9]\d{0,3}$/.test(page)) {
    return res.status(400).json({ error: 'Invalid page.' });
  }
  const start = (Number(page) - 1) * 12;
  try {
    const { data, error } = await supabaseClient().from('approved_reviews')
      .select('id,reviewer_name,designation,organization,body,rating,featured,submitted_at,relationship,has_avatar')
      .order('submitted_at', { ascending: false }).range(start, start + 12);
    if (error) throw error;
    return res.status(200).json({ reviews: data.slice(0, 12), hasMore: data.length > 12 });
  } catch {
    return res.status(503).json({ error: 'The service is temporarily unavailable.' });
  }
}
