import { neon } from '@neondatabase/serverless';
import { runtimeDatabaseUrl, migrationDatabaseUrl } from '../api/_lib/environment.js';

const pooled = new URL(runtimeDatabaseUrl());
const direct = new URL(migrationDatabaseUrl());
if (pooled.hostname.replace('-pooler.', '.') !== direct.hostname || pooled.pathname !== direct.pathname || pooled.username !== direct.username) throw new Error('Runtime and migration connections target different databases');
const sql = neon(direct.href);
const rows = await sql`SELECT current_database() AS db, current_user AS db_user, to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS migration_table, EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'alo_site') AS application_schema`;
console.log('Direct connection: OK; runtime and direct targets match; application schema exists:', rows[0].application_schema, '; Drizzle migration table exists:', rows[0].migration_table);
