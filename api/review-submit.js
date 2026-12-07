import { createClient } from '@supabase/supabase-js';
import { createHash, randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { z } from 'zod';

const schema = z.object({
  name: z.string().trim().min(1).max(120), email: z.union([z.literal(''), z.string().trim().email().max(254)]),
  designation: z.string().trim().max(120), organization: z.string().trim().max(160), relationship: z.string().trim().max(100),
  body: z.string().trim().min(10).max(5000), rating: z.number().int().min(1).max(5), consent: z.literal(true),
  captchaToken: z.string().min(1).max(4096), image: z.string().max(2800000).nullable(),
}).strict();
const configured = () => ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'REVIEW_RATE_LIMIT_SALT'].every(k => !!process.env[k]) && process.env.REVIEW_SUBMISSIONS_ENABLED === 'true';
async function redis(command) {
  const response = await fetch(process.env.UPSTASH_REDIS_REST_URL, { method: 'POST', headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(command), signal: AbortSignal.timeout(5000) });
  const result = await response.json(); if (!response.ok || result.error) throw new Error('Rate limit unavailable'); return result.result;
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!configured()) return res.status(503).json({ error: 'Review submissions are temporarily unavailable.' });
  if (req.method === 'GET') return res.status(200).json({ siteKey: process.env.TURNSTILE_SITE_KEY });
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Method not allowed.' }); }
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Please check your review details and consent.' });
  const input = parsed.data;
  const ip = req.headers['x-vercel-forwarded-for']?.split(',')[0]?.trim();
  if (!ip) return res.status(503).json({ error: 'Review submissions are temporarily unavailable.' });
  let uploadedPath, duplicateKey;
  const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const ipHash = createHash('sha256').update(process.env.REVIEW_RATE_LIMIT_SALT + ip).digest('hex');
    const rate = await redis(['EVAL', "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],3600) end; return n", '1', `review:ip:${ipHash}`]);
    if (rate > 5) return res.status(429).json({ error: 'Too many attempts. Please try again later.' });
    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: process.env.TURNSTILE_SECRET_KEY, response: input.captchaToken, remoteip: ip }), signal: AbortSignal.timeout(5000) });
    const challenge = await verify.json();
    if (!verify.ok || !challenge.success || challenge.hostname !== 'aloshrine.ink' || challenge.action !== 'review_submit') return res.status(400).json({ error: 'Verification failed. Please try again.' });
    const hash = createHash('sha256').update([input.name.toLowerCase(), input.body, input.rating].join('\0')).digest('hex');
    duplicateKey = `review:duplicate:${hash}`;
    if (await redis(['SET', duplicateKey, '1', 'EX', '86400', 'NX']) !== 'OK') { duplicateKey = null; return res.status(429).json({ error: 'This review was recently submitted.' }); }
    if (input.image) {
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(input.image)) throw new Error('Invalid image');
      const buffer = Buffer.from(input.image, 'base64');
      if (!buffer.length || buffer.length > 2 * 1024 * 1024) throw new Error('Invalid image');
      let converted;
      try { const image = sharp(buffer, { limitInputPixels: 16000000, failOn: 'error' }); const info = await image.metadata(); if (!['jpeg', 'png', 'webp'].includes(info.format) || info.pages > 1) throw new Error(); converted = await image.rotate().resize(512, 512, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer(); }
      catch { await redis(['DEL', duplicateKey]); duplicateKey = null; return res.status(400).json({ error: 'Please choose a valid JPEG, PNG or WebP image under 2 MB.' }); }
      uploadedPath = `reviews/${randomUUID()}.webp`;
      const uploaded = await client.storage.from('review-avatars').upload(uploadedPath, converted, { contentType: 'image/webp', upsert: false });
      if (uploaded.error) throw uploaded.error;
    }
    const result = await client.rpc('submit_site_review_v2', { p_name: input.name, p_email: input.email || null, p_designation: input.designation || null, p_organization: input.organization || null, p_body: input.body, p_rating: input.rating, p_relationship: input.relationship || null, p_avatar_path: uploadedPath || null, p_consent: true });
    if (result.error) throw result.error;
    return res.status(201).json({ success: true });
  } catch {
    if (uploadedPath) await client.storage.from('review-avatars').remove([uploadedPath]).catch(() => {});
    if (duplicateKey) await redis(['DEL', duplicateKey]).catch(() => {});
    return res.status(503).json({ error: 'Review submission failed. Please try again later.' });
  }
}
