import { describe, expect, it, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { contactSchema, postSlugSchema } from '../api/_lib/validation.js';
import { runtimeDatabaseUrl, migrationDatabaseUrl } from '../api/_lib/environment.js';
import contact from '../api/contact.js';
import { authorizeAdmin } from '../api/_lib/admin-auth.js';

const response = () => ({ code: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.code = n; return this; }, json(body) { this.body = body; return this; } });
describe('foundation validation', () => {
  it('accepts a valid contact and rejects malformed data', () => {
    const value = { name: 'A', email: 'person@example.com', service: 'Other', message: 'A message long enough to be valid.' };
    expect(contactSchema.safeParse(value).success).toBe(true);
    expect(contactSchema.safeParse({ ...value, email: 'not-an-email' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...value, message: 'short' }).success).toBe(false);
    expect(contactSchema.safeParse({ ...value, service: 'unknown' }).success).toBe(false);
  });
  it('validates post slugs', () => {
    expect(postSlugSchema.safeParse('an-article-2').success).toBe(true);
    expect(postSlugSchema.safeParse('../draft').success).toBe(false);
  });
  it('requires separate direct migration credentials', () => {
    expect(() => runtimeDatabaseUrl({})).toThrow();
    expect(() => migrationDatabaseUrl({ DATABASE_URL_UNPOOLED: 'postgresql://user:pass@db-pooler.example/db' })).toThrow();
    expect(migrationDatabaseUrl({ DATABASE_URL_UNPOOLED: 'postgresql://user:pass@db.example/db' })).toContain('db.example');
  });
});
describe('fail-closed endpoints', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('does not accept contact submissions by default', async () => {
    vi.stubEnv('CONTACT_API_ENABLED', 'false'); const res = response();
    await contact({ method: 'POST', body: {} }, res); expect(res.code).toBe(503);
  });
  it('rejects unconfigured or unauthenticated admin requests', async () => {
    vi.stubEnv('ADMIN_USER_ID', ''); const res = response();
    await authorizeAdmin({ headers: {} }, res); expect(res.code).toBe(503);
    vi.stubEnv('ADMIN_USER_ID', 'admin'); vi.stubEnv('NEON_AUTH_BASE_URL', 'https://auth.example.com'); vi.stubEnv('NEON_AUTH_JWKS_URL', 'https://auth.example.com/jwks');
    await authorizeAdmin({ headers: {} }, res); expect(res.code).toBe(401);
    await authorizeAdmin({ headers: { authorization: 'Bearer invalid' } }, res); expect(res.code).toBe(401);
  });
});
describe('migration boundaries', () => {
  it('only prepares application schema and contains the required constraints', () => {
    const name = readdirSync('database/migrations').find(file => file.endsWith('.sql'));
    expect(name).toBeTruthy(); const sql = readFileSync(`database/migrations/${name}`, 'utf8');
    for (const table of ['admin_profiles', 'posts', 'categories', 'tags', 'post_tags', 'reviews', 'media', 'messages', 'audit_logs']) expect(sql).toContain(`"${table}"`);
    expect(sql).toContain('reviews_rating_check'); expect(sql).toContain('posts_published_date_check');
    expect(sql).not.toMatch(/\b(?:DROP|TRUNCATE|GRANT|REVOKE)\b/i);
    expect(sql).not.toMatch(/neon_auth/i);
  });
});
