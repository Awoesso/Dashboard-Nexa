-- Catalog-only production inventory. Every statement is SELECT-only.
-- Do not run this against a different project than the intended target.

SELECT
  current_database() AS database_name,
  current_setting('server_version') AS server_version,
  now() AS inspected_at;

SELECT
  n.nspname AS schema_name,
  c.relname AS object_name,
  CASE c.relkind
    WHEN 'r' THEN 'table'
    WHEN 'p' THEN 'partitioned_table'
    WHEN 'v' THEN 'view'
    WHEN 'm' THEN 'materialized_view'
    WHEN 'f' THEN 'foreign_table'
  END AS object_type,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname IN ('public', 'storage')
  AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
  AND c.relname NOT LIKE 'pg_%'
ORDER BY n.nspname, object_type, c.relname;

SELECT
  table_schema,
  table_name,
  column_name,
  data_type,
  udt_name,
  is_nullable
FROM information_schema.columns
WHERE table_schema IN ('public', 'storage')
ORDER BY table_schema, table_name, ordinal_position;

SELECT
  n.nspname AS schema_name,
  c.relname AS view_name,
  c.reloptions AS options
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE c.relkind IN ('v', 'm')
  AND n.nspname IN ('public', 'storage')
ORDER BY n.nspname, c.relname;

SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual IS NOT NULL AS has_using_condition,
  with_check IS NOT NULL AS has_check_condition
FROM pg_policies
ORDER BY schemaname, tablename, policyname;

SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  t.tgname AS trigger_name,
  p.proname AS function_name
FROM pg_trigger AS t
JOIN pg_class AS c ON c.oid = t.tgrelid
JOIN pg_namespace AS n ON n.oid = c.relnamespace
JOIN pg_proc AS p ON p.oid = t.tgfoid
WHERE NOT t.tgisinternal
  AND n.nspname IN ('public', 'auth', 'storage')
ORDER BY n.nspname, c.relname, t.tgname;

SELECT
  e.evtname AS event_trigger_name,
  e.evtevent,
  e.evtenabled,
  p.proname AS function_name
FROM pg_event_trigger AS e
JOIN pg_proc AS p ON p.oid = e.evtfoid
ORDER BY e.evtname;

SELECT
  n.nspname AS schema_name,
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS arguments,
  pg_get_function_result(p.oid) AS result_type,
  p.prosecdef AS security_definer,
  p.proconfig AS settings
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname IN ('public', 'auth')
  AND p.prokind IN ('f', 'p')
ORDER BY n.nspname, p.proname, arguments;

SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  con.conname AS constraint_name,
  con.contype AS constraint_type,
  con.convalidated AS validated
FROM pg_constraint AS con
JOIN pg_class AS c ON c.oid = con.conrelid
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
ORDER BY c.relname, con.conname;

SELECT
  id AS bucket_id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
ORDER BY id;

SELECT extname, extversion
FROM pg_extension
ORDER BY extname;
