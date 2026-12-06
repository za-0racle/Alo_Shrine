import { database, respondError } from './_lib/database.js';

const services = new Set(['Website Development', 'Data Analytics', 'Training', 'Robotics / IoT', 'Graphic Design', 'Digital Services', 'Business Consultation', 'Other']);
const string = (value, max) => typeof value === 'string' && value.trim().length <= max ? value.trim() : null;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  // Keep public submissions disabled until abuse protection is configured.
  if (process.env.CONTACT_API_ENABLED !== 'true') return res.status(503).json({ error: 'Contact submissions are not available yet.' });
  const input = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const name = string(input.name, 120), email = string(input.email, 254), phone = string(input.phone ?? '', 40), service = string(input.service, 80), message = string(input.message, 5000);
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone === null || !services.has(service) || !message || message.length < 20) {
    return res.status(400).json({ error: 'Please provide valid contact details and a message of at least 20 characters.' });
  }
  try {
    const sql = database();
    await sql`INSERT INTO alo_site.messages (name, email, phone, service, message) VALUES (${name}, ${email}, ${phone}, ${service}, ${message})`;
    return res.status(201).json({ ok: true });
  } catch (error) { return respondError(res, error); }
}
