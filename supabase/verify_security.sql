-- Read-only verification in the Supabase SQL Editor. Review results before exposing alo_site.
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS force_rls
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'alo_site' AND c.relkind = 'r' ORDER BY c.relname;

SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies WHERE schemaname = 'alo_site' OR (schemaname = 'storage' AND tablename = 'objects') ORDER BY schemaname, tablename, policyname;

SELECT table_schema, table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema IN ('alo_site', 'public') AND grantee IN ('anon', 'authenticated', 'PUBLIC')
AND (table_schema = 'alo_site' OR table_name IN ('published_posts', 'approved_reviews', 'blog_categories'))
ORDER BY table_schema, table_name, grantee, privilege_type;

SELECT p.oid::regprocedure AS function_name, p.prosecdef AS security_definer,
has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute,
has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role_can_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname IN ('is_site_admin', 'submit_site_review', 'submit_site_review_v2', 'approved_review_avatar')
ORDER BY p.proname;

SELECT id, public, file_size_limit, allowed_mime_types FROM storage.buckets WHERE id IN ('site-media', 'review-avatars');
SELECT EXISTS (SELECT 1 FROM alo_site.admin_profiles a JOIN auth.users u ON u.id = a.auth_user_id WHERE lower(u.email) = lower('adedokun.khaleed@kingshouselearning.com')) AS specified_admin_has_profile;
SELECT pg_get_viewdef('public.published_posts'::regclass, true) AS published_posts_definition;
SELECT pg_get_viewdef('public.approved_reviews'::regclass, true) AS approved_reviews_definition;
SELECT event_object_table, trigger_name, action_statement FROM information_schema.triggers WHERE trigger_schema = 'alo_site' ORDER BY event_object_table, trigger_name;
