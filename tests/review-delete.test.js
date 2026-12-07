import { describe, it, expect, vi } from 'vitest';
const mock = vi.hoisted(() => ({ authorize: vi.fn(), client: vi.fn() }));
vi.mock('../api/_lib/admin-auth.js', () => ({ authorizeAdmin: mock.authorize }));
vi.mock('../api/_lib/supabase.js', () => ({ supabaseClient: mock.client }));
import handler from '../api/admin/review-delete.js';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
describe('review deletion authorization', () => {
  it('does not access a review without administrator authorization', async () => {
    mock.authorize.mockResolvedValue(null); mock.client.mockClear();
    await handler({ method: 'POST', headers: {}, body: { id: 1 } }, response());
    expect(mock.client).not.toHaveBeenCalled();
  });
  it('rejects invalid identifiers before database access', async () => {
    mock.authorize.mockResolvedValue({ id: 'admin' }); mock.client.mockClear();
    const res = response(); await handler({ method: 'POST', headers: {}, body: { id: '../photo' } }, res);
    expect(res.code).toBe(400); expect(mock.client).not.toHaveBeenCalled();
  });
});
