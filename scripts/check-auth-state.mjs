import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
const rows = await sql`SELECT EXISTS (SELECT 1 FROM neon_auth.account a WHERE a."userId" = ${process.env.ADMIN_USER_ID} AND a."providerId" = 'credential' AND a.password IS NOT NULL) AS password_set, (SELECT count(*) FROM neon_auth.session s WHERE s."userId" = ${process.env.ADMIN_USER_ID} AND s."expiresAt" > now()) AS active_sessions`;
console.log(JSON.stringify(rows[0]));
