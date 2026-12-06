import { database, respondError } from './_lib/database.js';
import { contactSchema } from './_lib/validation.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  // Keep public submissions disabled until abuse protection is configured.
  if (process.env.CONTACT_API_ENABLED !== 'true') return res.status(503).json({ error: 'Contact submissions are not available yet.' });
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide valid contact details and a message of at least 20 characters.' });
  }
  const { name, email, phone, service, message } = parsed.data;
  try {
    const sql = database();
    await sql`INSERT INTO alo_site.messages (name, email, phone, service, message) VALUES (${name}, ${email}, ${phone}, ${service}, ${message})`;
    return res.status(201).json({ ok: true });
  } catch (error) { return respondError(res, error); }
}
