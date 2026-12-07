CREATE SCHEMA "alo_site";
--> statement-breakpoint
CREATE TABLE "alo_site"."admin_profiles" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"auth_user_id" uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

-- Authorization is based only on the authenticated Supabase user ID.
CREATE FUNCTION public.is_site_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$ SELECT EXISTS (SELECT 1 FROM alo_site.admin_profiles WHERE auth_user_id = (SELECT auth.uid())) $$;
REVOKE ALL ON FUNCTION public.is_site_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_site_admin() TO authenticated;

ALTER TABLE alo_site.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.post_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.media ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE alo_site.audit_logs ENABLE ROW LEVEL SECURITY;

-- No client can create or change an administrator profile.
CREATE POLICY admin_profile_read ON alo_site.admin_profiles FOR SELECT TO authenticated USING (auth_user_id = (SELECT auth.uid()));
CREATE POLICY admin_posts ON alo_site.posts FOR ALL TO authenticated USING ((SELECT public.is_site_admin())) WITH CHECK ((SELECT public.is_site_admin()));
CREATE POLICY admin_categories ON alo_site.categories FOR ALL TO authenticated USING ((SELECT public.is_site_admin())) WITH CHECK ((SELECT public.is_site_admin()));
CREATE POLICY admin_tags ON alo_site.tags FOR ALL TO authenticated USING ((SELECT public.is_site_admin())) WITH CHECK ((SELECT public.is_site_admin()));
CREATE POLICY admin_post_tags ON alo_site.post_tags FOR ALL TO authenticated USING ((SELECT public.is_site_admin())) WITH CHECK ((SELECT public.is_site_admin()));
CREATE POLICY admin_reviews ON alo_site.reviews FOR ALL TO authenticated USING ((SELECT public.is_site_admin())) WITH CHECK ((SELECT public.is_site_admin()));
CREATE POLICY admin_media ON alo_site.media FOR ALL TO authenticated USING ((SELECT public.is_site_admin())) WITH CHECK ((SELECT public.is_site_admin()));
CREATE POLICY admin_messages ON alo_site.messages FOR ALL TO authenticated USING ((SELECT public.is_site_admin())) WITH CHECK ((SELECT public.is_site_admin()));
CREATE POLICY admin_audit_read ON alo_site.audit_logs FOR SELECT TO authenticated USING ((SELECT public.is_site_admin()));

REVOKE ALL ON ALL TABLES IN SCHEMA alo_site FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA alo_site FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA alo_site TO authenticated;
GRANT SELECT ON alo_site.admin_profiles, alo_site.audit_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON alo_site.posts, alo_site.categories, alo_site.tags, alo_site.post_tags, alo_site.reviews, alo_site.media, alo_site.messages TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA alo_site TO authenticated;

-- These owner-run views expose a fixed, non-private projection only.
CREATE VIEW public.published_posts WITH (security_barrier = true) AS
  SELECT slug, title, excerpt, body, category, published_at
  FROM alo_site.posts WHERE status = 'published' AND published_at <= now();
CREATE VIEW public.approved_reviews WITH (security_barrier = true) AS
  SELECT id, reviewer_name, designation, organization, body, rating, featured, submitted_at
  FROM alo_site.reviews WHERE status = 'approved';
REVOKE ALL ON public.published_posts, public.approved_reviews FROM PUBLIC;
GRANT SELECT ON public.published_posts, public.approved_reviews TO anon, authenticated;

-- A narrow RPC prevents callers from supplying moderation fields.
CREATE FUNCTION public.submit_site_review(p_name text, p_email text, p_designation text, p_organization text, p_body text, p_rating integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF length(trim(coalesce(p_name, ''))) NOT BETWEEN 1 AND 120 OR length(trim(coalesce(p_body, ''))) NOT BETWEEN 10 AND 5000 OR p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 OR length(coalesce(p_email, '')) > 254 OR length(coalesce(p_designation, '')) > 120 OR length(coalesce(p_organization, '')) > 160 THEN
    RAISE EXCEPTION 'Invalid review';
  END IF;
  INSERT INTO alo_site.reviews (reviewer_name, email, designation, organization, body, rating)
  VALUES (trim(p_name), nullif(trim(p_email), ''), nullif(trim(p_designation), ''), nullif(trim(p_organization), ''), trim(p_body), p_rating);
END $$;
REVOKE ALL ON FUNCTION public.submit_site_review(text,text,text,text,text,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_site_review(text,text,text,text,text,integer) TO anon, authenticated;

INSERT INTO storage.buckets (id, name, public) VALUES ('site-media', 'site-media', true) ON CONFLICT (id) DO NOTHING;
CREATE POLICY site_media_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'site-media' AND (SELECT public.is_site_admin()));
CREATE POLICY site_media_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'site-media' AND (SELECT public.is_site_admin())) WITH CHECK (bucket_id = 'site-media' AND (SELECT public.is_site_admin()));
CREATE POLICY site_media_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'site-media' AND (SELECT public.is_site_admin()));
CREATE POLICY site_media_admin_select ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'site-media' AND (SELECT public.is_site_admin()));
