import { defineConfig } from "vite";
import { resolve } from "node:path";
import { loadEnv } from "vite";
import authConfig from "./api/auth-config.js";
import adminSession from "./api/admin/session.js";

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
  "admin",
  "contact",
  "404",
];

export default defineConfig(({ mode }) => ({
  plugins: [{
    name: "local-admin-api",
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), "");
      for (const key of ["NEON_AUTH_BASE_URL", "NEON_AUTH_JWKS_URL", "ADMIN_USER_ID"]) {
        if (!process.env[key] && env[key]) process.env[key] = env[key];
      }
      const handlers = { "/api/auth-config": authConfig, "/api/admin/session": adminSession };
      server.middlewares.use(async (req, res, next) => {
        const handler = handlers[new URL(req.url, "http://localhost").pathname];
        if (!handler) return next();
        res.status = (code) => { res.statusCode = code; return res; };
        res.json = (data) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(data)); return res; };
        try { await handler(req, res); }
        catch { if (!res.headersSent) res.status(500).json({ error: "The service is temporarily unavailable." }); else res.end(); }
      });
    },
  }],
  build: {
    target: "es2018",
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((page) => [page, resolve(__dirname, `${page}.html`)]),
      ),
    },
  },
}));

