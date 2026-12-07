import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
const service = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc: service.rpc, storage: { from: service.from } }) }));
import handler from '../api/review-submit.js';
import sharp from 'sharp';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
const valid = { name: 'Test User', email: '', designation: '', organization: '', relationship: '', body: 'A valid example review.', rating: 5, consent: true, captchaToken: 'test', image: null };
describe('review protections', () => {
  beforeEach(() => {
    for (const key of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'UPSTASH_REDIS_REST_TOKEN', 'REVIEW_RATE_LIMIT_SALT']) vi.stubEnv(key, 'test');
    vi.stubEnv('UPSTASH_REDIS_REST_URL', 'https://redis.example'); vi.stubEnv('REVIEW_SUBMISSIONS_ENABLED', 'true');
    service.rpc.mockReset(); service.from.mockReset();
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it('rejects fake image bytes without uploading or inserting', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url, options) => {
      if (url.includes('turnstile')) return { ok: true, json: async () => ({ success: true, hostname: 'aloshrine.ink', action: 'review_submit' }) };
      const command = JSON.parse(options.body);
      return { ok: true, json: async () => ({ result: command[0] === 'SET' ? 'OK' : 1 }) };
    }));
    const res = response(); await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '192.0.2.1' }, body: { ...valid, image: Buffer.from('not an image').toString('base64') } }, res);
    expect(res.code).toBe(400); expect(service.from).not.toHaveBeenCalled(); expect(service.rpc).not.toHaveBeenCalled();
  });
  it('rejects failed bot verification without inserting', async () => {
    vi.stubGlobal('fetch', vi.fn(async url => ({ ok: true, json: async () => url.includes('turnstile') ? ({ success: false }) : ({ result: 1 }) })));
    const res = response(); await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '192.0.2.1' }, body: valid }, res);
    expect(res.code).toBe(400); expect(service.rpc).not.toHaveBeenCalled();
  });
  it('rejects a valid challenge issued for another action', async () => {
    vi.stubGlobal('fetch', vi.fn(async url => ({ ok: true, json: async () => url.includes('turnstile') ? ({ success: true, hostname: 'aloshrine.ink', action: 'other' }) : ({ result: 1 }) })));
    const res = response(); await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '192.0.2.1' }, body: valid }, res);
    expect(res.code).toBe(400); expect(service.rpc).not.toHaveBeenCalled();
  });
  it('converts a valid image and submits it only through the privileged RPC', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url, options) => {
      if (url.includes('turnstile')) return { ok: true, json: async () => ({ success: true, hostname: 'aloshrine.ink', action: 'review_submit' }) };
      const command = JSON.parse(options.body); return { ok: true, json: async () => ({ result: command[0] === 'SET' ? 'OK' : 1 }) };
    }));
    const upload = vi.fn().mockResolvedValue({ error: null }); service.from.mockReturnValue({ upload }); service.rpc.mockResolvedValue({ error: null });
    const image = (await sharp({ create: { width: 2, height: 2, channels: 3, background: '#ffffff' } }).png().toBuffer()).toString('base64');
    const res = response(); await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '192.0.2.1' }, body: { ...valid, image } }, res);
    expect(res.code).toBe(201); expect(service.from).toHaveBeenCalledWith('review-avatars');
    expect(upload).toHaveBeenCalledWith(expect.stringMatching(/^reviews\/[0-9a-f-]{36}\.webp$/), expect.any(Buffer), expect.objectContaining({ contentType: 'image/webp' }));
    expect(service.rpc).toHaveBeenCalledWith('submit_site_review_v2', expect.objectContaining({ p_consent: true, p_rating: 5 }));
  });
  it('removes an uploaded image when saving the review fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url, options) => {
      if (url.includes('turnstile')) return { ok: true, json: async () => ({ success: true, hostname: 'aloshrine.ink', action: 'review_submit' }) };
      const command = JSON.parse(options.body); return { ok: true, json: async () => ({ result: command[0] === 'SET' ? 'OK' : 1 }) };
    }));
    const remove = vi.fn().mockResolvedValue({ error: null }); service.from.mockReturnValue({ upload: vi.fn().mockResolvedValue({ error: null }), remove }); service.rpc.mockResolvedValue({ error: new Error('database failure') });
    const image = (await sharp({ create: { width: 2, height: 2, channels: 3, background: '#ffffff' } }).png().toBuffer()).toString('base64');
    const res = response(); await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '192.0.2.1' }, body: { ...valid, image } }, res);
    expect(res.code).toBe(503); expect(remove).toHaveBeenCalledWith([expect.stringMatching(/^reviews\//)]);
  });
});
