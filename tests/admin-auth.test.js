import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';

const response = () => ({ status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
describe('administrator JWT authorization', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.doUnmock('jose'); vi.resetModules(); });
  it('accepts only an unexpired signed token for the configured administrator and issuer', async () => {
    const { privateKey, publicKey } = await generateKeyPair('EdDSA', { extractable: true });
    const jwk = await exportJWK(publicKey); jwk.kid = 'test-key'; jwk.alg = 'EdDSA';
    vi.doMock('jose', async () => ({ ...await vi.importActual('jose'), createRemoteJWKSet: () => createLocalJWKSet({ keys: [jwk] }) }));
    const { authorizeAdmin } = await import('../api/_lib/admin-auth.js');
    vi.stubEnv('NEON_AUTH_BASE_URL', 'https://auth.example.com/auth');
    vi.stubEnv('NEON_AUTH_JWKS_URL', 'https://auth.example.com/jwks');
    vi.stubEnv('ADMIN_USER_ID', 'admin-1');
    const token = (subject, issuer, expiry = '5m') => new SignJWT({}).setProtectedHeader({ alg: 'EdDSA', kid: 'test-key' }).setIssuer(issuer).setSubject(subject).setExpirationTime(expiry).sign(privateKey);
    const request = async value => { const res = response(); const user = await authorizeAdmin({ headers: { authorization: `Bearer ${value}` } }, res); return { res, user }; };
    expect((await request(await token('admin-1', 'https://auth.example.com'))).user.sub).toBe('admin-1');
    expect((await request(await token('someone-else', 'https://auth.example.com'))).res.code).toBe(403);
    expect((await request(await token('admin-1', 'https://other.example.com'))).res.code).toBe(401);
    expect((await request(await token('admin-1', 'https://auth.example.com', '1 second ago'))).res.code).toBe(401);
  });
});
