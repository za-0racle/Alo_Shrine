import { describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ from: vi.fn(), select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() }));
vi.mock('../api/_lib/supabase.js', () => ({ supabaseClient: () => ({ from: state.from }) }));
import article from '../api/article.js';
const response = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(code) { this.code = code; return this; }, send(body) { this.body = body; return this; }, end() { return this; } });
describe('server-rendered article', () => {
  it('uses only the published view and escapes hostile article data', async () => {
    state.from.mockReturnValue({ select: state.select }); state.select.mockReturnValue({ eq: state.eq }); state.eq.mockReturnValue({ maybeSingle: state.maybeSingle });
    state.maybeSingle.mockResolvedValue({ data: { slug: 'hello', title: '<script>x</script>', body: '<script>x</script>', excerpt: 'Test', published_at: '2026-01-01', tags: [] }, error: null });
    const res = response(); await article({ method: 'GET', query: { slug: 'hello' } }, res);
    expect(state.from).toHaveBeenCalledWith('published_posts'); expect(res.code).toBe(200);
    expect(res.body).not.toContain('<script>x</script>'); expect(res.body).toContain('&lt;script&gt;');
  });
  it('returns 404 for absent published articles', async () => {
    state.maybeSingle.mockResolvedValue({ data: null, error: null });
    const res = response(); await article({ method: 'GET', query: { slug: 'missing' } }, res); expect(res.code).toBe(404);
  });
});
