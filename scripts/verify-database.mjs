import pg from 'pg';
import { migrationDatabaseUrl } from '../api/_lib/environment.js';

const expected = ['admin_profiles', 'posts', 'categories', 'tags', 'post_tags', 'reviews', 'media', 'messages', 'audit_logs'];
const client = new pg.Client({ connectionString: migrationDatabaseUrl() });
try {
  await client.connect();
  const tables = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'alo_site'");
  const found = new Set(tables.rows.map(row => row.table_name));
  if (expected.some(name => !found.has(name))) throw new Error('Missing application tables');
  const constraints = await client.query("SELECT conname, contype FROM pg_constraint WHERE connamespace = 'alo_site'::regnamespace");
  const names = new Set(constraints.rows.map(row => row.conname));
  for (const name of ['posts_status_check', 'posts_published_date_check', 'reviews_status_check', 'reviews_rating_check']) if (!names.has(name)) throw new Error('Missing expected constraint');
  if (constraints.rows.filter(row => row.contype === 'p').length !== 9 || constraints.rows.filter(row => row.contype === 'f').length !== 8) throw new Error('Unexpected primary or foreign key count');
  const indexes = await client.query("SELECT indexname FROM pg_indexes WHERE schemaname='alo_site'");
  const indexNames = new Set(indexes.rows.map(row => row.indexname));
  for (const name of ['admin_profiles_auth_user_id_unique', 'posts_slug_unique', 'posts_publication_idx', 'posts_category_idx', 'categories_slug_unique', 'tags_slug_unique', 'post_tags_tag_idx', 'reviews_status_submitted_idx', 'messages_created_idx', 'audit_logs_created_idx', 'audit_logs_entity_idx']) if (!indexNames.has(name)) throw new Error('Missing expected index');
  const migrations = await client.query('SELECT count(*)::int AS n FROM drizzle.__drizzle_migrations');
  if (migrations.rows[0].n !== 1) throw new Error('Unexpected migration history');

  await client.query('BEGIN');
  try {
    const category = await client.query("INSERT INTO alo_site.categories (name,slug) VALUES ('Phase 1B verification', 'phase1b-verification-temporary') RETURNING id");
    const post = await client.query("INSERT INTO alo_site.posts (title,slug,category_id) VALUES ('Phase 1B verification','phase1b-verification-temporary',$1) RETURNING status, published_at", [category.rows[0].id]);
    if (post.rows[0].status !== 'draft' || post.rows[0].published_at !== null) throw new Error('Incorrect post defaults');
    await client.query("INSERT INTO alo_site.posts (title,slug,status,published_at) VALUES ('Phase 1B scheduled','phase1b-scheduled-temporary','published',now() + interval '1 day')");
    const publicRows = await client.query("SELECT slug FROM alo_site.posts WHERE slug = ANY($1) AND status = 'published' AND published_at <= now()", [['phase1b-verification-temporary', 'phase1b-scheduled-temporary']]);
    if (publicRows.rowCount !== 0) throw new Error('Draft or scheduled content exposed by publication predicate');
    const review = await client.query("INSERT INTO alo_site.reviews (reviewer_name,body,rating) VALUES ('Phase 1B verification','Temporary verification',5) RETURNING status, featured");
    if (review.rows[0].status !== 'pending' || review.rows[0].featured !== false) throw new Error('Incorrect review defaults');
    await client.query('SAVEPOINT invalid_rating');
    try { await client.query("INSERT INTO alo_site.reviews (reviewer_name,body,rating) VALUES ('Phase 1B verification','Temporary verification',6)"); throw new Error('Rating constraint did not reject invalid data'); }
    catch (error) { if (error.code !== '23514') throw error; await client.query('ROLLBACK TO SAVEPOINT invalid_rating'); }
    await client.query('SAVEPOINT invalid_foreign_key');
    try { await client.query('INSERT INTO alo_site.post_tags (post_id, tag_id) VALUES (-1,-1)'); throw new Error('Foreign key constraint did not reject invalid data'); }
    catch (error) { if (error.code !== '23503') throw error; await client.query('ROLLBACK TO SAVEPOINT invalid_foreign_key'); }
  } finally { await client.query('ROLLBACK'); }
  console.log('Database verification passed: 9 tables, primary/foreign keys, indexes, checks, defaults, migration history, and rollback-only temporary records.');
} finally { await client.end(); }
