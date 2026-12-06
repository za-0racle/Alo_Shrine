import { createRemoteJWKSet, jwtVerify } from 'jose';

let cachedUrl, cachedKeys;
export async function authorizeAdmin(req, res) {
  const base = process.env.NEON_AUTH_BASE_URL;
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
  const adminId = process.env.ADMIN_USER_ID;
  if (!base || !jwksUrl || !adminId) {
    res.status(503).json({ error: 'Admin access is not configured.' });
    return null;
  }
  const token = /^Bearer ([^\s]+)$/.exec(req.headers.authorization || '')?.[1];
  if (!token) { res.status(401).json({ error: 'Sign in required.' }); return null; }
  try {
    if (cachedUrl !== jwksUrl) { cachedKeys = createRemoteJWKSet(new URL(jwksUrl)); cachedUrl = jwksUrl; }
    const { payload } = await jwtVerify(token, cachedKeys, { issuer: new URL(base).origin, algorithms: ['EdDSA'], requiredClaims: ['sub', 'exp'] });
    if (payload.sub !== adminId) { res.status(403).json({ error: 'Administrator access required.' }); return null; }
    return payload;
  } catch {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return null;
  }
}
