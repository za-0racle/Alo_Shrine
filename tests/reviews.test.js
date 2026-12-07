import { describe, expect, it, vi } from 'vitest';
const mock = vi.hoisted(() => ({ from: vi.fn(), select: vi.fn(), order: vi.fn(), range: vi.fn() }));
vi.mock('../api/_lib/supabase.js', () => ({ supabaseClient: () => ({ from: mock.from }) }));
import reviews from '../api/reviews.js';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });

describe('public reviews API', () => {
  it('reads only the approved public projection and paginates', async () => {
    mock.from.mockReturnValue({ select: mock.select });
    mock.select.mockReturnValue({ order: mock.order });
    mock.order.mockReturnValue({ range: mock.range });
    mock.range.mockResolvedValue({ data: Array.from({ length: 13 }, (_, id) => ({ id })), error: null });
    const res = response();
    await reviews({ method: 'GET', query: { page: '2' } }, res);
    expect(mock.from).toHaveBeenCalledWith('approved_reviews');
    expect(mock.select.mock.calls[0][0]).not.toMatch(/email|avatar_path/);
    expect(mock.range).toHaveBeenCalledWith(12, 24);
    expect(res.body.reviews).toHaveLength(12);
    expect(res.body.hasMore).toBe(true);
  });
  it('rejects writes and invalid pages', async () => {
    const write = response(); await reviews({ method: 'POST' }, write); expect(write.code).toBe(405);
    const invalid = response(); await reviews({ method: 'GET', query: { page: '-1' } }, invalid); expect(invalid.code).toBe(400);
  });
});
