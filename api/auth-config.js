export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  if (!process.env.NEON_AUTH_BASE_URL) return res.status(503).json({ error: 'Sign-in is not configured.' });
  return res.status(200).json({ authUrl: process.env.NEON_AUTH_BASE_URL });
}
