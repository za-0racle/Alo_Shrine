import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import authConfig from "./api/auth-config.js";
import adminSession from "./api/admin/session.js";
import reviews from "./api/reviews.js";
import reviewAvatar from "./api/review-avatar.js";
import reviewSubmit from "./api/review-submit.js";
import editorial from "./api/editorial.js";
import article from "./api/article.js";
import deleteReview from "./api/admin/review-delete.js";

const pages = [
  "index",
  "about",
  "experience",
  "skills",
  "projects",
  "oracle-tek",
  "education",
  "data-analytics",
  "writing",
  "blog",
  "review",
  "admin",
  "contact",
  "404",
];

function addMyStoryRoutes(server) {
  server.middlewares.use((req, res, next) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/about.html" || url.pathname === "/about" || url.pathname === "/about/") {
      res.statusCode = 308;
      res.setHeader("Location", `/my-story${url.search}`);
      res.end();
      return;
    }
    if (url.pathname === "/my-story") {
      req.url = `/about.html${url.search}`;
    }
    next();
  });
}

export default defineConfig(({ mode }) => ({
  plugins: [{
    name: "local-admin-api",
    configureServer(server) {
      addMyStoryRoutes(server);
      const env = loadEnv(mode, process.cwd(), "");
      for (const key of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "REVIEW_SUBMISSIONS_ENABLED", "TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "REVIEW_RATE_LIMIT_SALT"]) {
        if (!process.env[key] && env[key]) process.env[key] = env[key];
      }
      const handlers = { "/api/auth-config": authConfig, "/api/admin/session": adminSession, "/api/admin/review-delete": deleteReview, "/api/reviews": reviews, "/api/review-avatar": reviewAvatar, "/api/review-submit": reviewSubmit, "/api/editorial": editorial };
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, "http://localhost");
        if (url.pathname === "/reviews" || url.pathname === "/reviews.html") {
          res.statusCode = 308; res.setHeader("Location", "/#testimonials"); return res.end();
        }
        if (url.pathname === "/review") {
          req.url = `${url.pathname}.html${url.search}`;
          return next();
        }
        const articleMatch = /^\/blog\/([^/]+)$/.exec(url.pathname);
        const handler = articleMatch ? article : handlers[url.pathname];
        if (!handler) return next();
        req.query = Object.fromEntries(url.searchParams);
        if (articleMatch) req.query.slug = articleMatch[1];
        if ((url.pathname === '/api/review-submit' || url.pathname === '/api/admin/review-delete') && req.method === 'POST') {
          let body = '';
          for await (const chunk of req) { body += chunk; if (body.length > 3_000_000) { res.statusCode = 413; return res.end(); } }
          try { req.body = JSON.parse(body); } catch { res.statusCode = 400; return res.end(); }
        }
        res.status = (code) => { res.statusCode = code; return res; };
        res.json = (data) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(data)); return res; };
        res.send = (data) => { res.end(data); return res; };
        try { await handler(req, res); }
        catch { if (!res.headersSent) res.status(500).json({ error: "The service is temporarily unavailable." }); else res.end(); }
      });
    },
    configurePreviewServer(server) {
      addMyStoryRoutes(server);
    },
  }],
  build: {
    target: "es2018",
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((page) => [page, fileURLToPath(new URL(`./${page}.html`, import.meta.url))]),
      ),
    },
  },
}));

