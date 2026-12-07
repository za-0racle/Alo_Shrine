import { describe, expect, it, vi, beforeEach } from 'vitest';
const mocked = vi.hoisted(() => ({ getUser: vi.fn(), rpc: vi.fn() }));
vi.mock('../api/_lib/supabase.js', () => ({ supabaseClient: () => ({ auth: { getUser: mocked.getUser }, rpc: mocked.rpc }) }));
import { authorizeAdmin } from '../api/_lib/admin-auth.js';
const response = () => ({ status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
describe('Supabase administrator authorization', () => {
  beforeEach(() => { vi.resetAllMocks(); });
  it('rejects missing and invalid sessions', async () => {
    const res = response(); await authorizeAdmin({ headers: {} }, res); expect(res.code).toBe(401);
    mocked.getUser.mockResolvedValue({ data: { user: null }, error: new Error('invalid') });
    await authorizeAdmin({ headers: { authorization: 'Bearer bad' } }, res); expect(res.code).toBe(401);
  });
  it('rejects signed-in non-admins and allows verified admins', async () => {
    const res = response(); mocked.getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null });
    mocked.rpc.mockResolvedValueOnce({ data: false, error: null }).mockResolvedValueOnce({ data: true, error: null });
    expect(await authorizeAdmin({ headers: { authorization: 'Bearer valid' } }, res)).toBeNull(); expect(res.code).toBe(403);
    expect((await authorizeAdmin({ headers: { authorization: 'Bearer valid' } }, response())).id).toBe('user');
    expect(mocked.getUser).toHaveBeenCalledWith('valid'); expect(mocked.rpc).toHaveBeenCalledWith('is_site_admin');
  });
  it('fails closed if authorization is unavailable', async () => {
    const res = response(); mocked.getUser.mockResolvedValue({ data: { user: { id: 'user' } }, error: null }); mocked.rpc.mockResolvedValue({ error: new Error('unavailable') });
    await authorizeAdmin({ headers: { authorization: 'Bearer valid' } }, res); expect(res.code).toBe(503);
  });
});
