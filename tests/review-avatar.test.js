import { describe, expect, it, vi, beforeEach } from 'vitest';
const mock = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), createSignedUrl: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc: mock.rpc, storage: { from: mock.from } }) }));
import handler from '../api/review-avatar.js';
const response = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; }, end() { return this; } });
describe('approved review photos', () => {
  beforeEach(() => { vi.resetAllMocks(); process.env.SUPABASE_URL = 'https://example.supabase.co'; process.env.SUPABASE_SECRET_KEY = 'test-secret'; });
  it('does not accept paths or return photos for unapproved reviews', async () => {
    const bad = response(); await handler({ method: 'GET', query: { id: '../private' } }, bad); expect(bad.code).toBe(400);
    mock.rpc.mockResolvedValue({ data: null, error: null });
    const missing = response(); await handler({ method: 'GET', query: { id: '1' } }, missing);
    expect(missing.code).toBe(404); expect(mock.from).not.toHaveBeenCalled();
  });
  it('uses the approved path for a short lived URL', async () => {
    mock.rpc.mockResolvedValue({ data: 'reviews/01234567-89ab-cdef-0123-456789abcdef.webp', error: null });
    mock.from.mockReturnValue({ createSignedUrl: mock.createSignedUrl });
    mock.createSignedUrl.mockResolvedValue({ data: { signedUrl: 'https://storage.example/signed' }, error: null });
    const res = response(); await handler({ method: 'GET', query: { id: '2' } }, res);
    expect(mock.rpc).toHaveBeenCalledWith('approved_review_avatar', { p_review_id: '2' });
    expect(mock.from).toHaveBeenCalledWith('review-avatars'); expect(mock.createSignedUrl).toHaveBeenCalledWith(expect.any(String), 60);
    expect(res.code).toBe(302); expect(res.headers['Cache-Control']).toBe('private, no-store');
  });
});
