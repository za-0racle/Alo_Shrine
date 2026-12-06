import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
const rows = await sql`SELECT table_name FROM information_schema.tables WHERE table_schema = 'alo_site' ORDER BY table_name`;
console.log('Existing alo_site tables:', rows.map(row => row.table_name).join(', ') || 'none');
