import { describe, expect, it, vi, afterEach } from 'vitest';
import handler from '../api/review-submit.js';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
describe('review submission safety', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('fails closed when protections are not enabled', async () => {
    vi.stubEnv('REVIEW_SUBMISSIONS_ENABLED', 'false');
    const res = response(); await handler({ method: 'POST', body: {} }, res); expect(res.code).toBe(503);
  });
  it('rejects missing consent and invalid ratings before contacting services', async () => {
    for (const key of ['SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'REVIEW_RATE_LIMIT_SALT']) vi.stubEnv(key, 'configured');
    vi.stubEnv('REVIEW_SUBMISSIONS_ENABLED', 'true');
    const res = response(); await handler({ method: 'POST', body: { name: 'Test', body: 'A test review', rating: 6, consent: false } }, res); expect(res.code).toBe(400);
  });
});
