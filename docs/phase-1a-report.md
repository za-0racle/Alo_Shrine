# Phase 1A — repository and backend foundation

## Executive summary

The existing Vite, vanilla JavaScript, multi-page site and Vercel Functions remain in place. A Drizzle schema, review-only initial migration, Zod validation, and Vitest tests have been added. No migration was executed, no database records were changed, and no Neon branch, deployment, push, or merge was created. The full admin dashboard and public blog remain out of scope.

## Checkpoint and branch

The work is on local branch `feature/alo-cms`, with checkpoint commit `62cd415` preserving the prior implementation. The generated `.browser-snapshot/` profile was excluded from Git; `.env.local`, `.neon`, `node_modules`, and `dist` are ignored. A pattern-based secret scan of candidate source files did not identify connection strings or private keys; it is not a comprehensive secret audit. The Phase 0 audit report was not found in this checkout, so the existing implementation was used as the available baseline.

## Dependencies

- `drizzle-orm` 0.45.4: application schema definitions.
- `drizzle-kit` 0.31.11: generating reviewable migrations locally.
- `zod` 4.6.7: contact and slug validation.
- `vitest` 5.1.2: automated foundation checks.
- Existing `@neondatabase/serverless` 1.2.2 remains the runtime driver. Existing Neon Auth and JOSE dependencies remain in use.

## Files

Added: `database/schema.js`, `database/migrations/` including generated SQL and Drizzle metadata, `drizzle.config.js`, `api/_lib/environment.js`, `api/_lib/validation.js`, `scripts/inspect-foundation.mjs`, `scripts/verify-build.mjs`, and `tests/`.

Modified: `.env.example`, `README.md`, `package.json`, `package-lock.json`, `api/_lib/database.js`, `api/contact.js`, and `api/posts.js`. The old `database/schema.sql` draft was removed from the working tree to avoid competing schema definitions; it remains in the checkpoint commit. `.gitignore` was updated before the checkpoint to exclude the browser profile.

## Proposed data model

The nine application tables are `admin_profiles`, `posts`, `categories`, `tags`, `post_tags`, `reviews`, `media`, `messages`, and `audit_logs`. Admin profiles hold opaque Neon Auth user IDs without a foreign key to Neon-managed tables. Posts include draft/published/archived state, scheduled publication, body text for rich content, cover media, author, category, tags, SEO fields and featured status. Reviews default to pending and restrict ratings to 1–5; private email is stored but no public reviews API exists. Messages retain the existing contact fields.

The draft `content` key/value table is deferred: the intended editable site content and publishing rules are not yet specified, and there is no current endpoint using it. Posts retain the legacy `category` text field to preserve the existing API response alongside `category_id`; future writes must keep these consistent or replace that compatibility field through a reviewed change. `updated_at` defaults on insert; future update code must set it explicitly. Rich-text output will need sanitization before rendering.

```mermaid
erDiagram
  ADMIN_PROFILES ||--o{ POSTS : authors
  ADMIN_PROFILES ||--o{ MEDIA : uploads
  ADMIN_PROFILES ||--o{ REVIEWS : moderates
  ADMIN_PROFILES ||--o{ AUDIT_LOGS : performs
  CATEGORIES ||--o{ POSTS : categorizes
  MEDIA ||--o{ POSTS : covers
  POSTS ||--o{ POST_TAGS : has
  TAGS ||--o{ POST_TAGS : labels
```

Nullable relationships use `SET NULL` to preserve content and history; deleting a post or tag removes its join rows. Messages are independent. Scheduled posts remain hidden by the existing API predicate `published_at <= now()`.

## Migration review

`database/migrations/0000_cool_aaron_stack.sql` creates `alo_site`, nine tables, constraints, foreign keys and indexes. Inspection found no drops, truncation, grants, or references to `neon_auth`. It has not been run or tested on a database. It assumes the target schema and tables do not already exist; inspect the target and test on an approved development branch before applying it. The linked production database currently has no `alo_site` tables, based on a read-only catalog query.

## Connectivity and configuration

A pooled `DATABASE_URL` successfully ran `SELECT 1`; no direct migration connection was configured or tested. `.env.example` separates `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, Auth URLs, administrator ID and the disabled contact toggle. The public Auth URL is served through the config endpoint; database credentials and admin identity stay server-side. The build scan checked 13 HTML entries and built text assets against configured sensitive environment values and found no matches. This scan is not proof against every possible encoding or secret.

## Authentication findings

The existing helper verifies an EdDSA JWT using the configured remote JWKS, issuer derived from the Auth URL origin, expiry, subject, and exact `ADMIN_USER_ID`. It fails closed when configuration or a bearer token is missing. Tests cover valid, wrong-user, wrong-issuer, and expired signed tokens using a local JWKS. The helper does not currently check an audience; the expected Neon token audience contract must be verified before deciding whether to require one. The reported browser sign-in failure and full real-account sign-in, session persistence, password reset and sign-out remain unverified. The administrator ID must be configured server-side in the deployment. No separate password storage or Neon Auth table modification was introduced.

## Security and verification

Contact submissions remain disabled by default; durable abuse protection is required before enabling them. Public posts are explicitly selected and exclude drafts, archived and future-dated publications. No public reviews endpoint was added. Application logs use a generic backend error rather than printing database errors. Review future logs and audit metadata to avoid sensitive data. npm's production dependency audit reported zero vulnerabilities at the time checked; this does not cover development dependencies or guarantee future safety.

Verification: `npm test` passed 7 tests across 2 files, covering validation, environment separation, disabled contact, JWT authorization and migration boundaries. `npm run build` passed. The build verification script confirmed 13 entries and checked configured sensitive values. No end-to-end browser authentication or actual migration execution was performed.

## Outstanding requirements and risks

1. Obtain the Phase 0 audit report and reconcile any missing baseline findings.
2. Resolve the reported admin sign-in failure and test real Neon Auth sign-in, authorization, reload and sign-out without sharing credentials.
3. Configure Vercel server-side variables and a direct migration URL; confirm Auth issuer/audience and trusted domains.
4. Review and test the generated migration on an approved development branch before any production change.
5. Add sanitization for rich text, a safe media upload/storage design, privacy-preserving review responses, and contact abuse protection before enabling related features.
6. Decide how to manage site content and reconcile the compatibility category text with categories.

## Acceptance and readiness

The local foundation, schema, migration preparation, and automated checks are complete for review. Phase 1A acceptance remains **conditional** on the missing audit baseline and unresolved end-to-end authentication and direct-connection verification. Phase 1B may be designed against this foundation, but production migration, authentication-dependent administration, and deployment should wait for those gaps and an approved migration test.
