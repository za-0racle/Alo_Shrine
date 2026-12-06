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

The `api/` directory contains Vercel Functions. `GET /api/posts` lists up to 50 published posts; `GET /api/posts?slug=example` retrieves one published post. Drafts and future-dated posts are excluded. `POST /api/contact` validates and stores a contact message. The existing contact form still opens the visitor's email app; it is not yet connected to this endpoint. The existing blog still uses its static article list.

Set `DATABASE_URL` as a server-side environment variable in Vercel and, for local development, in the ignored `.env.local` file. Never use a `VITE_` prefix for database credentials. The schema in `database/schema.sql` has not been applied automatically; review and test migrations on a Neon development branch using a direct connection before production. Use a pooled connection for the application. Vite's standalone dev server does not run Vercel Functions; use Vercel's local development tooling to exercise the endpoints.

The public contact endpoint is a foundation, not yet connected to the form; add durable abuse protection before exposing it to visitors. Administrative endpoints and an admin portal must enforce authentication and explicit administrator authorization before they can edit content or read messages. They have not yet been implemented.

The admin sign-in page is `/admin.html`. Set `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, and the exact Neon Auth user ID in `ADMIN_USER_ID` as server-side environment variables in Vercel and `.env.local`. The sign-in page exposes only the public Auth URL; the server verifies the JWT signature, issuer, expiry, and user ID before allowing access. No account registration is provided by the page. Add the deployed site origin as a trusted Neon Auth domain. The admin page is an authentication shell; content and message management are not implemented yet. `npm run dev` serves the admin authentication endpoints locally; other Vercel Functions require Vercel's local development tooling.
