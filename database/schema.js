import { sql } from 'drizzle-orm';
import { pgSchema, bigint, bigserial, boolean, check, index, integer, jsonb, primaryKey, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const alo = pgSchema('alo_site');
const id = () => bigserial('id', { mode: 'number' }).primaryKey();
const ref = (name) => bigint(name, { mode: 'number' });
const created = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const updated = () => timestamp('updated_at', { withTimezone: true }).notNull().defaultNow();

// Neon Auth owns identities; the ID is an opaque subject, not a cross-schema FK.
export const adminProfiles = alo.table('admin_profiles', {
  id: id(), authUserId: text('auth_user_id').notNull(), displayName: text('display_name').notNull(),
  createdAt: created(), updatedAt: updated(),
}, t => [uniqueIndex('admin_profiles_auth_user_id_unique').on(t.authUserId)]);

export const categories = alo.table('categories', {
  id: id(), name: text('name').notNull(), slug: text('slug').notNull(), createdAt: created(), updatedAt: updated(),
}, t => [uniqueIndex('categories_slug_unique').on(t.slug)]);
export const tags = alo.table('tags', {
  id: id(), name: text('name').notNull(), slug: text('slug').notNull(), createdAt: created(), updatedAt: updated(),
}, t => [uniqueIndex('tags_slug_unique').on(t.slug)]);

export const media = alo.table('media', {
  id: id(), url: text('url').notNull(), altText: text('alt_text').notNull().default(''), mimeType: text('mime_type'),
  uploadedBy: ref('uploaded_by').references(() => adminProfiles.id, { onDelete: 'set null' }), createdAt: created(),
});

export const posts = alo.table('posts', {
  id: id(), title: text('title').notNull(), slug: text('slug').notNull(), excerpt: text('excerpt').notNull().default(''),
  body: text('body').notNull().default(''), category: text('category').notNull().default('Article'),
  authorId: ref('author_id').references(() => adminProfiles.id, { onDelete: 'set null' }),
  categoryId: ref('category_id').references(() => categories.id, { onDelete: 'set null' }),
  coverMediaId: ref('cover_media_id').references(() => media.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('draft'), publishedAt: timestamp('published_at', { withTimezone: true }),
  seoTitle: text('seo_title'), seoDescription: text('seo_description'), featured: boolean('featured').notNull().default(false),
  createdAt: created(), updatedAt: updated(),
}, t => [uniqueIndex('posts_slug_unique').on(t.slug), index('posts_publication_idx').on(t.status, t.publishedAt),
  index('posts_category_idx').on(t.categoryId), check('posts_status_check', sql`${t.status} in ('draft', 'published', 'archived')`),
  check('posts_published_date_check', sql`${t.status} <> 'published' or ${t.publishedAt} is not null`)]);

export const postTags = alo.table('post_tags', {
  postId: ref('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  tagId: ref('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
}, t => [primaryKey({ columns: [t.postId, t.tagId] }), index('post_tags_tag_idx').on(t.tagId)]);

export const reviews = alo.table('reviews', {
  id: id(), reviewerName: text('reviewer_name').notNull(), email: text('email'), designation: text('designation'), organization: text('organization'),
  body: text('body').notNull(), rating: integer('rating').notNull(), status: text('status').notNull().default('pending'), featured: boolean('featured').notNull().default(false),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(), moderatedAt: timestamp('moderated_at', { withTimezone: true }),
  moderatedBy: ref('moderated_by').references(() => adminProfiles.id, { onDelete: 'set null' }),
}, t => [check('reviews_rating_check', sql`${t.rating} between 1 and 5`), check('reviews_status_check', sql`${t.status} in ('pending', 'approved', 'rejected')`), index('reviews_status_submitted_idx').on(t.status, t.submittedAt)]);

export const messages = alo.table('messages', {
  id: id(), name: text('name').notNull(), email: text('email').notNull(), phone: text('phone').notNull().default(''),
  service: text('service').notNull(), message: text('message').notNull(), createdAt: created(), readAt: timestamp('read_at', { withTimezone: true }),
}, t => [index('messages_created_idx').on(t.createdAt)]);

export const auditLogs = alo.table('audit_logs', {
  id: id(), actorId: ref('actor_id').references(() => adminProfiles.id, { onDelete: 'set null' }),
  action: text('action').notNull(), entityType: text('entity_type').notNull(), entityId: text('entity_id'),
  metadata: jsonb('metadata'), createdAt: created(),
}, t => [index('audit_logs_created_idx').on(t.createdAt), index('audit_logs_entity_idx').on(t.entityType, t.entityId)]);
