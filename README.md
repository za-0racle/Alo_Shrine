# Khaleed Adedokun — Personal Brand & Business Website

A lightweight multi-page website connecting Khaleed's work in technology, data, education and entrepreneurship with Oracle TEK Global Solutions.

## Stack and setup

Vite, semantic HTML5, CSS3 and vanilla JavaScript ES modules. No frontend framework is used.

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Editing content

All maintainable content lives in `src/data/`: profile, experience, education, certifications, skills, projects, services, social links and contact information. Shared UI lives in `src/js/components.js`; global interactions and themes live in `src/js/main.js`; styling is in `src/css/`.

Add verified assets to `public/images/profile/`, `public/images/projects/`, `public/images/certifications/`, `public/images/business/` and `public/images/education/`. The expected profile filename is `profile.jpg`. Add the verified CV at `public/documents/khaleed-adedokun-cv.pdf`, then enable a CV link.

To add a project, append an object to `src/data/projects.js` using an existing filter category. Add live or GitHub URLs only after verifying them. Update `src/data/social-links.js` and `src/data/contact.js` only with public details.

## Contact and deployment

The contact form validates locally but intentionally does not send until a backend or form provider is connected. Never place private API keys in frontend code.

Run `npm run build` and deploy `dist/` to any static host. The canonical tags, robots file and sitemap are configured for `https://aloshrine.ink`.

## Backend foundation

Supabase is the intended database, authentication and media provider. The version-controlled SQL in `supabase/migrations/` contains the initial schema. The live project exposes the upgraded public views; verify private schema and policies before making further changes. `database/legacy-neon/` and `scripts/legacy-neon/` preserve the prior implementation as historical references; do not run them. The existing Neon database and its data are not copied or deleted by this code change.

Previous local Neon settings were backed up to ignored `.env.neon-backup.local` and `.neon.backup.local` before being removed from active local configuration. Treat those backups as sensitive.

1. In the Supabase dashboard, obtain the project URL and **publishable** key from Connect or API Keys. Add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the ignored `.env.local` and to the Vercel project's environment variables. Do not put a secret or service-role key in these fields. The optional server-only SUPABASE_SECRET_KEY enables approved review photos; never expose it in frontend variables. Never send keys or passwords in chat.
2. The existing Supabase project already exposes upgraded public views. Do not rerun the initial table-creation migration. Inspect the existing schema and policies with `supabase/verify_security.sql`.
3. In **Authentication → Users**, create your email/password user. In the SQL editor, provision the administrator profile as a privileged database operator using the exact user's ID, for example `INSERT INTO alo_site.admin_profiles (auth_user_id, display_name) VALUES ('YOUR_AUTH_USER_UUID', 'Administrator');`. Never grant profile writes to client roles. Disable public signup if it is not needed.
4. In **Authentication → URL Configuration**, allow `http://localhost:5173/admin.html` and the production `https://aloshrine.ink/admin.html` as redirect URLs. Configure production email delivery before relying on password recovery. Restart `npm run dev` after updating `.env.local`; Vite serves the admin auth endpoints locally. Other Vercel Functions require Vercel's local development tooling.

The public blog uses `/api/editorial` and server-rendered `/blog/:slug` routes alongside existing external articles. `/api/contact` remains disabled; the existing contact mechanism remains in place. The admin page provides sign-in, recovery, dashboard listings and management workflows, subject to live authorization verification.

The approved-reviews view excludes email, and review submissions remain pending. The protected submission endpoint must remain disabled until its external protections and moderation are verified. Article Markdown is sanitized on the server. The site-media bucket is public; do not upload confidential files.

Run `npm test` and `npm run build` to check the local foundation. Live Auth, RLS, storage and database behavior require a configured Supabase project and have not yet been verified.


## Dashboard and review setup

In Supabase Authentication -> URL Configuration, set the Site URL to `https://aloshrine.ink`. Add the exact production Redirect URL `https://aloshrine.ink/admin.html`. For local testing, additionally allow `http://localhost:5173/admin.html` and, only if used, `http://127.0.0.1:5173/admin.html`. Recovery requests from non-loopback hosts always return to the canonical production URL. The same `/admin.html` page handles login, recovery and password reset; there is no separate callback route. Configure email delivery for password recovery and verify that custom email templates use the supplied redirect URL.

The dashboard queries `alo_site` with the administrator's authenticated session. In Supabase API settings, add `alo_site` to the exposed schemas while retaining existing exposed schemas. First verify the migration's RLS policies and grants; schema exposure does not replace RLS. Do not allow client writes to administrator profiles.

An optional `SUPABASE_SECRET_KEY` (server only, in `.env.local` and Vercel environment settings) enables short-lived links to approved review photographs. Never use a `VITE_` prefix for this key. To prepare review submissions, configure a Cloudflare Turnstile widget for `aloshrine.ink`, add `TURNSTILE_SITE_KEY` and server-only `TURNSTILE_SECRET_KEY`, create an Upstash Redis database and add server-only `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, and set a long random server-only `REVIEW_RATE_LIMIT_SALT`. Keep `REVIEW_SUBMISSIONS_ENABLED=false` until CAPTCHA, rate limiting, image handling, storage, and moderation are tested; then set it to `true` on Vercel. Submission requires Vercel's forwarded client IP and is restricted to the `aloshrine.ink` Turnstile hostname. Do not send keys or passwords in chat.

Run `supabase/verify_security.sql` in the Supabase SQL Editor to inspect table RLS, policies, grants, RPC execution privileges, storage restrictions, the specified administrator profile, public view definitions and audit triggers. Exposure of `alo_site` in the Data API should wait until these checks are reviewed.

New rich-text articles use versioned Tiptap documents in `posts.content_json` as their authoritative content; `body` contains a plain-text fallback. Existing Markdown articles continue to use `body` and are edited without conversion. Unsupported existing structured formats are protected from editing. The server validates editor documents and sanitizes rendered HTML. Chart blocks accept bounded numeric input and render with an accessible data table. Existing external articles remain on the blog page.

## Implementation register

The cumulative website enhancement plan and phase status are recorded in [docs/implementation-register.md](docs/implementation-register.md). Phase 1 is complete and pending visual approval; future phases remain pending implementation.
