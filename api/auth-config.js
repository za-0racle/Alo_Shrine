export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const url = process.env.SUPABASE_URL, publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey || !publishableKey.startsWith('sb_publishable_')) return res.status(503).json({ error: 'Sign-in is not configured.' });
  return res.status(200).json({ url, publishableKey });
}
