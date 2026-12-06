import { authorizeAdmin } from '../_lib/admin-auth.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const user = await authorizeAdmin(req, res);
  if (user) return res.status(200).json({ authenticated: true });
}
