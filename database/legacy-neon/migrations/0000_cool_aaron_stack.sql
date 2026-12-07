CREATE SCHEMA "alo_site";
--> statement-breakpoint
CREATE TABLE "alo_site"."admin_profiles" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"auth_user_id" text NOT NULL,
	"display_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alo_site"."audit_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"actor_id" bigint,
	"action" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alo_site"."categories" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alo_site"."media" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"alt_text" text DEFAULT '' NOT NULL,
	"mime_type" text,
	"uploaded_by" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "alo_site"."messages" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"service" text NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "alo_site"."post_tags" (
	"post_id" bigint NOT NULL,
	"tag_id" bigint NOT NULL,
	CONSTRAINT "post_tags_post_id_tag_id_pk" PRIMARY KEY("post_id","tag_id")
);
--> statement-breakpoint
CREATE TABLE "alo_site"."posts" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"excerpt" text DEFAULT '' NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"category" text DEFAULT 'Article' NOT NULL,
	"author_id" bigint,
	"category_id" bigint,
	"cover_media_id" bigint,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"seo_title" text,
	"seo_description" text,
	"featured" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "posts_status_check" CHECK ("alo_site"."posts"."status" in ('draft', 'published', 'archived')),
	CONSTRAINT "posts_published_date_check" CHECK ("alo_site"."posts"."status" <> 'published' or "alo_site"."posts"."published_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "alo_site"."reviews" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"reviewer_name" text NOT NULL,
	"email" text,
	"designation" text,
	"organization" text,
	"body" text NOT NULL,
	"rating" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"moderated_at" timestamp with time zone,
	"moderated_by" bigint,
	CONSTRAINT "reviews_rating_check" CHECK ("alo_site"."reviews"."rating" between 1 and 5),
	CONSTRAINT "reviews_status_check" CHECK ("alo_site"."reviews"."status" in ('pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "alo_site"."tags" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "alo_site"."audit_logs" ADD CONSTRAINT "audit_logs_actor_id_admin_profiles_id_fk" FOREIGN KEY ("actor_id") REFERENCES "alo_site"."admin_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alo_site"."media" ADD CONSTRAINT "media_uploaded_by_admin_profiles_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "alo_site"."admin_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alo_site"."post_tags" ADD CONSTRAINT "post_tags_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "alo_site"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alo_site"."post_tags" ADD CONSTRAINT "post_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "alo_site"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alo_site"."posts" ADD CONSTRAINT "posts_author_id_admin_profiles_id_fk" FOREIGN KEY ("author_id") REFERENCES "alo_site"."admin_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alo_site"."posts" ADD CONSTRAINT "posts_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "alo_site"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alo_site"."posts" ADD CONSTRAINT "posts_cover_media_id_media_id_fk" FOREIGN KEY ("cover_media_id") REFERENCES "alo_site"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alo_site"."reviews" ADD CONSTRAINT "reviews_moderated_by_admin_profiles_id_fk" FOREIGN KEY ("moderated_by") REFERENCES "alo_site"."admin_profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_profiles_auth_user_id_unique" ON "alo_site"."admin_profiles" USING btree ("auth_user_id");--> statement-breakpoint
CREATE INDEX "audit_logs_created_idx" ON "alo_site"."audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "alo_site"."audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_slug_unique" ON "alo_site"."categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "messages_created_idx" ON "alo_site"."messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "post_tags_tag_idx" ON "alo_site"."post_tags" USING btree ("tag_id");--> statement-breakpoint
CREATE UNIQUE INDEX "posts_slug_unique" ON "alo_site"."posts" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "posts_publication_idx" ON "alo_site"."posts" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "posts_category_idx" ON "alo_site"."posts" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "reviews_status_submitted_idx" ON "alo_site"."reviews" USING btree ("status","submitted_at");--> statement-breakpoint
CREATE UNIQUE INDEX "tags_slug_unique" ON "alo_site"."tags" USING btree ("slug");