import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { contactSchema, postSlugSchema } from '../api/_lib/validation.js';
import contact from '../api/contact.js';
const response = () => ({ setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
describe('validation and disabled contact', () => {
  it('validates contact input and slugs', () => {
    expect(contactSchema.safeParse({ name: 'A', email: 'a@example.com', service: 'Other', message: 'A sufficiently long message.' }).success).toBe(true);
    expect(contactSchema.safeParse({ email: 'invalid' }).success).toBe(false);
    expect(postSlugSchema.safeParse('valid-slug').success).toBe(true);
    expect(postSlugSchema.safeParse('../draft').success).toBe(false);
  });
  it('keeps contact disabled regardless of flags', async () => { const res = response(); await contact({ method: 'POST', body: {} }, res); expect(res.code).toBe(503); });
});
describe('Supabase SQL policy boundaries', () => {
  const sql = readFileSync('supabase/migrations/20261206000000_alo_site.sql', 'utf8');
  it('prepares all application tables with RLS', () => {
    for (const name of ['admin_profiles','posts','categories','tags','post_tags','reviews','media','messages','audit_logs']) {
      expect(sql).toContain(`"${name}"`); expect(sql).toContain(`ALTER TABLE alo_site.${name} ENABLE ROW LEVEL SECURITY`);
    }
    expect(sql).toContain('REFERENCES auth.users(id) ON DELETE CASCADE');
  });
  it('limits public projections and protects review moderation and storage', () => {
    const reviewsView = sql.split('CREATE VIEW public.approved_reviews')[1].split(';')[0];
    expect(reviewsView).not.toMatch(/\bemail\b/i); expect(reviewsView).toContain("status = 'approved'");
    expect(sql).toContain("status = 'published' AND published_at <= now()");
    const reviewInsert = sql.split('INSERT INTO alo_site.reviews')[1].split(';')[0];
    expect(reviewInsert).not.toMatch(/moderated|featured|status/i);
    expect(sql).toContain("bucket_id = 'site-media' AND (SELECT public.is_site_admin())");
    expect(sql).not.toMatch(/(?:DROP|TRUNCATE)\s+(?:TABLE|SCHEMA)/i);
  });
});
