-- Incremental upgrade for the existing alo_site schema. Run in Supabase SQL Editor.
-- Does not create users, replace tables, or remove existing content.
BEGIN;
DO $$ BEGIN
 IF (SELECT count(*) FROM information_schema.tables WHERE table_schema='alo_site' AND table_type='BASE TABLE' AND table_name IN ('admin_profiles','posts','categories','tags','post_tags','reviews','media','messages','audit_logs')) <> 9 THEN
 RAISE EXCEPTION 'Expected nine existing alo_site tables; stop and inspect database'; END IF;
 IF NOT EXISTS (SELECT 1 FROM alo_site.admin_profiles) THEN RAISE EXCEPTION 'Register administrator first'; END IF;
END $$;
ALTER TABLE alo_site.posts ADD COLUMN IF NOT EXISTS content_json jsonb, ADD COLUMN IF NOT EXISTS reading_time integer CHECK (reading_time > 0);
ALTER TABLE alo_site.media ADD COLUMN IF NOT EXISTS file_name text, ADD COLUMN IF NOT EXISTS bucket_name text DEFAULT 'site-media', ADD COLUMN IF NOT EXISTS storage_path text, ADD COLUMN IF NOT EXISTS file_size bigint CHECK (file_size >= 0), ADD COLUMN IF NOT EXISTS width integer CHECK (width > 0), ADD COLUMN IF NOT EXISTS height integer CHECK (height > 0), ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS media_storage_path_unique ON alo_site.media(bucket_name,storage_path);
ALTER TABLE alo_site.categories ADD COLUMN IF NOT EXISTS description text, ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE alo_site.reviews ADD COLUMN IF NOT EXISTS relationship text, ADD COLUMN IF NOT EXISTS avatar_path text, ADD COLUMN IF NOT EXISTS consent_at timestamptz, ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
-- Existing reviews are preserved; new submissions require consent via the RPC.
CREATE OR REPLACE FUNCTION alo_site.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['admin_profiles','posts','categories','tags','media','reviews'] LOOP
 EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON alo_site.%I',t);
 EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON alo_site.%I FOR EACH ROW EXECUTE FUNCTION alo_site.set_updated_at()',t);
END LOOP; END $$;
INSERT INTO alo_site.categories(name,slug,description,sort_order) VALUES
('Politics & Governance','politics-governance','Politics, public policy and leadership',10),
('History & Heritage','history-heritage','History, civilizations and heritage',20),
('Data & Statistics','data-statistics','Data analysis and statistical insights',30),
('Technology','technology','Software and digital systems',40),
('Artificial Intelligence','artificial-intelligence','AI research and applications',50),
('Education','education','Learning and teaching',60),
('Economics & Business','economics-business','Economics and entrepreneurship',70),
('Society & Culture','society-culture','Social and cultural perspectives',80),
('Science & Research','science-research','Science and evidence-based inquiry',90),
('Innovation','innovation','Ideas and emerging solutions',100),
('Global Affairs','global-affairs','International developments',110),
('Personal Perspectives','personal-perspectives','Opinions and reflections',120),
('Philosophy & Ideas','philosophy-ideas','Ethics and critical thinking',130),
('Career & Development','career-development','Professional growth',140)
ON CONFLICT (slug) DO NOTHING;
-- Preserve existing view column order and types; append public fields.
CREATE OR REPLACE VIEW public.published_posts WITH (security_barrier=true) AS
SELECT p.slug,p.title,p.excerpt,p.body,coalesce(c.name,p.category) AS category,p.published_at,
p.id,p.featured,p.seo_title,p.seo_description,p.reading_time,p.updated_at,m.url AS cover_image_url,m.alt_text AS cover_image_alt,a.display_name AS author_name,c.slug AS category_slug,p.content_json,
coalesce((SELECT jsonb_agg(jsonb_build_object('name',t.name,'slug',t.slug) ORDER BY t.name) FROM alo_site.post_tags pt JOIN alo_site.tags t ON t.id=pt.tag_id WHERE pt.post_id=p.id),'[]'::jsonb) AS tags
FROM alo_site.posts p LEFT JOIN alo_site.categories c ON c.id=p.category_id LEFT JOIN alo_site.media m ON m.id=p.cover_media_id LEFT JOIN alo_site.admin_profiles a ON a.id=p.author_id WHERE p.status='published' AND p.published_at<=now();
CREATE OR REPLACE VIEW public.approved_reviews WITH (security_barrier=true) AS
SELECT id,reviewer_name,designation,organization,body,rating,featured,submitted_at,relationship,(avatar_path IS NOT NULL) AS has_avatar FROM alo_site.reviews WHERE status='approved';
CREATE OR REPLACE VIEW public.blog_categories WITH (security_barrier=true) AS SELECT id,name,slug,description,sort_order FROM alo_site.categories;
REVOKE ALL ON public.published_posts,public.approved_reviews,public.blog_categories FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.published_posts,public.approved_reviews,public.blog_categories TO anon,authenticated;
-- Only trusted backend may submit. Never expose service_role key in browser.
REVOKE ALL ON FUNCTION public.submit_site_review(text,text,text,text,text,integer) FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.submit_site_review_v2(p_name text,p_email text,p_designation text,p_organization text,p_body text,p_rating integer,p_relationship text,p_avatar_path text,p_consent boolean) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE new_id bigint;
BEGIN
 IF p_consent IS DISTINCT FROM true OR length(trim(coalesce(p_name,''))) NOT BETWEEN 1 AND 120 OR length(trim(coalesce(p_body,''))) NOT BETWEEN 10 AND 5000 OR p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 OR length(coalesce(p_email,''))>254 OR length(coalesce(p_designation,''))>120 OR length(coalesce(p_organization,''))>160 OR length(coalesce(p_relationship,''))>100 OR (p_avatar_path IS NOT NULL AND p_avatar_path !~ '^reviews/[0-9a-f-]{36}\.webp$') THEN RAISE EXCEPTION 'Invalid review'; END IF;
 INSERT INTO alo_site.reviews(reviewer_name,email,designation,organization,body,rating,relationship,avatar_path,consent_at,status,featured) VALUES(trim(p_name),nullif(trim(p_email),''),nullif(trim(p_designation),''),nullif(trim(p_organization),''),trim(p_body),p_rating,nullif(trim(p_relationship),''),p_avatar_path,now(),'pending',false) RETURNING id INTO new_id;
 RETURN new_id;
END $$;
REVOKE ALL ON FUNCTION public.submit_site_review_v2(text,text,text,text,text,integer,text,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.submit_site_review_v2(text,text,text,text,text,integer,text,text,boolean) TO service_role;
-- Backend uses this RPC to resolve approved photo paths before issuing short-lived signed URLs.
CREATE OR REPLACE FUNCTION public.approved_review_avatar(p_review_id bigint) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT avatar_path FROM alo_site.reviews WHERE id=p_review_id AND status='approved' $$;
REVOKE ALL ON FUNCTION public.approved_review_avatar(bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.approved_review_avatar(bigint) TO service_role;
-- Pending photos remain private. No anonymous upload or read policies.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('review-avatars','review-avatars',false,2097152,ARRAY['image/webp']) ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=2097152,allowed_mime_types=ARRAY['image/webp'];
DROP POLICY IF EXISTS review_avatar_admin_read ON storage.objects;
CREATE POLICY review_avatar_admin_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='review-avatars' AND (SELECT public.is_site_admin()));
UPDATE storage.buckets SET file_size_limit=10485760,allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif'] WHERE id='site-media';
-- Stamp moderation automatically on status transitions.
CREATE OR REPLACE FUNCTION alo_site.stamp_review_moderation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN IF NEW.status IS DISTINCT FROM OLD.status THEN IF NEW.status='pending' THEN NEW.moderated_at=NULL; NEW.moderated_by=NULL; ELSE NEW.moderated_at=now(); SELECT id INTO NEW.moderated_by FROM alo_site.admin_profiles WHERE auth_user_id=auth.uid(); END IF; END IF; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS stamp_review_moderation ON alo_site.reviews;
CREATE TRIGGER stamp_review_moderation BEFORE UPDATE ON alo_site.reviews FOR EACH ROW EXECUTE FUNCTION alo_site.stamp_review_moderation();
-- Audit metadata intentionally excludes review emails, article bodies and other private content.
CREATE OR REPLACE FUNCTION alo_site.audit_admin_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor bigint; row_data jsonb; old_status text; new_status text;
BEGIN
 SELECT id INTO actor FROM alo_site.admin_profiles WHERE auth_user_id=auth.uid();
 IF actor IS NULL THEN RETURN NULL; END IF;
 IF TG_OP='DELETE' THEN row_data=to_jsonb(OLD); ELSE row_data=to_jsonb(NEW); END IF;
 IF TG_OP<>'INSERT' THEN old_status=to_jsonb(OLD)->>'status'; END IF;
 IF TG_OP<>'DELETE' THEN new_status=to_jsonb(NEW)->>'status'; END IF;
 INSERT INTO alo_site.audit_logs(actor_id,action,entity_type,entity_id,metadata) VALUES(actor,lower(TG_OP),TG_TABLE_NAME,coalesce(row_data->>'id',concat(row_data->>'post_id',':',row_data->>'tag_id')),jsonb_strip_nulls(jsonb_build_object('old_status',old_status,'new_status',new_status)));
 RETURN NULL;
END $$;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['posts','categories','tags','post_tags','reviews','media','messages'] LOOP EXECUTE format('DROP TRIGGER IF EXISTS audit_admin_change ON alo_site.%I',t); EXECUTE format('CREATE TRIGGER audit_admin_change AFTER INSERT OR UPDATE OR DELETE ON alo_site.%I FOR EACH ROW EXECUTE FUNCTION alo_site.audit_admin_change()',t); END LOOP; END $$;
REVOKE ALL ON FUNCTION alo_site.audit_admin_change(),alo_site.stamp_review_moderation(),alo_site.set_updated_at() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA alo_site FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA alo_site TO authenticated;
GRANT SELECT ON alo_site.admin_profiles,alo_site.audit_logs TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON alo_site.posts,alo_site.categories,alo_site.tags,alo_site.post_tags,alo_site.reviews,alo_site.media,alo_site.messages TO authenticated;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA alo_site TO authenticated;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['admin_profiles','posts','categories','tags','post_tags','reviews','media','messages','audit_logs'] LOOP EXECUTE format('ALTER TABLE alo_site.%I ENABLE ROW LEVEL SECURITY',t); END LOOP; END $$;
COMMIT;
-- Verification (read-only)
SELECT tablename,rowsecurity FROM pg_tables WHERE schemaname='alo_site' ORDER BY tablename;
SELECT name,slug FROM alo_site.categories ORDER BY sort_order,name;
SELECT id,public,file_size_limit FROM storage.buckets WHERE id IN ('site-media','review-avatars');
