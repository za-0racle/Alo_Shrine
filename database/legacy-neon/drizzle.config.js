import { defineConfig } from 'drizzle-kit';

// Generation needs no database connection. Migration execution must use the direct URL.
const directUrl = process.env.DATABASE_URL_UNPOOLED;
if (directUrl && new URL(directUrl).hostname.includes('-pooler')) throw new Error('Migration connection must be direct');
export default defineConfig({ dialect: 'postgresql', schema: './database/schema.js', out: './database/migrations', ...(directUrl ? { dbCredentials: { url: directUrl } } : {}) });
