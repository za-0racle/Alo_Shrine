import { defineConfig } from 'drizzle-kit';

// Generation needs no database connection. Migration execution must use the direct URL.
export default defineConfig({ dialect: 'postgresql', schema: './database/schema.js', out: './database/migrations' });
