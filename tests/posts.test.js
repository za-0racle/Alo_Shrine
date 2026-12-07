import { describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ from: vi.fn(), select: vi.fn(), order: vi.fn(), limit: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() }));
vi.mock('../api/_lib/supabase.js', () => ({ supabaseClient: () => ({ from: state.from }) }));
import posts from '../api/posts.js';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
describe('public posts API', () => {
  it('reads the public projection and returns its existing contract', async () => {
    state.from.mockReturnValue({ select: state.select }); state.select.mockReturnValue({ order: state.order }); state.order.mockReturnValue({ limit: state.limit }); state.limit.mockResolvedValue({ data: [{ slug: 'published' }], error: null });
    const res = response(); await posts({ method: 'GET', query: {} }, res);
    expect(state.from).toHaveBeenCalledWith('published_posts'); expect(res.code).toBe(200); expect(res.body.posts).toEqual([{ slug: 'published' }]);
  });
  it('rejects malformed slugs before contacting the database', async () => {
    state.from.mockClear(); const res = response(); await posts({ method: 'GET', query: { slug: '../draft' } }, res);
    expect(res.code).toBe(400); expect(state.from).not.toHaveBeenCalled();
  });
});
