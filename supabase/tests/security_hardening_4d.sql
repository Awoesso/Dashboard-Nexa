-- Vérifications de catalogue 4D. À exécuter sur Supabase local uniquement.
\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
  function_row record;
  anon_allowed boolean;
  authenticated_allowed boolean;
BEGIN
  IF to_regprocedure('public.handle_new_user()') IS NOT NULL THEN
    RAISE EXCEPTION 'obsolete handle_new_user function still exists';
  END IF;

  FOR function_row IN
    SELECT p.oid, p.proname, p.oid::regprocedure AS identity
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public'
      AND p.prosecdef
      AND p.proname IN (
        'archive_store_before_auth_user_delete',
        'authenticated_mfa_requirement_met',
        'create_multivendor_order',
        'create_order_notification',
        'create_order_status_notification',
        'create_payment_notification',
        'guard_store_premium_settings',
        'guard_store_template_assignment',
        'has_store_feature',
        'initialize_auth_user',
        'owns_store',
        'rls_auto_enable',
        'update_updated_at'
      )
  LOOP
    anon_allowed := has_function_privilege('anon', function_row.oid, 'EXECUTE');
    authenticated_allowed := has_function_privilege('authenticated', function_row.oid, 'EXECUTE');

    IF function_row.proname='create_multivendor_order' THEN
      IF NOT anon_allowed OR NOT authenticated_allowed THEN
        RAISE EXCEPTION 'checkout EXECUTE grants changed on %', function_row.identity;
      END IF;
    ELSIF function_row.proname IN ('owns_store','authenticated_mfa_requirement_met') THEN
      IF anon_allowed OR NOT authenticated_allowed THEN
        RAISE EXCEPTION 'unexpected EXECUTE grants on %', function_row.identity;
      END IF;
    ELSIF anon_allowed OR authenticated_allowed THEN
      RAISE EXCEPTION 'client EXECUTE remains on %', function_row.identity;
    END IF;
  END LOOP;
END $$;

CREATE FUNCTION public._test_4d_default_function_acl()
RETURNS boolean
LANGUAGE sql
AS 'SELECT true';

DO $$
BEGIN
  IF has_function_privilege('anon', 'public._test_4d_default_function_acl()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public._test_4d_default_function_acl()', 'EXECUTE') THEN
    RAISE EXCEPTION 'default function ACL grants EXECUTE to a client role';
  END IF;
END $$;

DROP FUNCTION public._test_4d_default_function_acl();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid='public.ai_usage'::regclass
      AND conname='ai_usage_user_id_fkey'
      AND confdeltype='n'
      AND convalidated
  ) THEN
    RAISE EXCEPTION 'ai_usage user FK is not validated SET NULL';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema='public'
      AND table_name='ai_usage'
      AND column_name='user_id'
      AND is_nullable='NO'
  ) THEN
    RAISE EXCEPTION 'ai_usage.user_id is still NOT NULL';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema='public'
      AND table_name='vendor_orders'
      AND column_name='full_order_total'
  ) THEN
    RAISE EXCEPTION 'vendor_orders still exposes full_order_total';
  END IF;
END $$;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001","aal":"aal1"}';
DO $$
BEGIN
  IF NOT public.owns_store(
    (SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001')
  ) THEN
    RAISE EXCEPTION 'authenticated owns_store call failed';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.products
    WHERE store_id=(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001')
  ) THEN
    RAISE EXCEPTION 'owner product policy regressed';
  END IF;
END $$;

ROLLBACK;
