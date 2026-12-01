-- But: retirer les EXECUTE clients inutiles des fonctions SECURITY DEFINER.
-- Risque: un appel RPC applicatif non recensé peut être refusé.
-- Impact: les policies gardent owns_store et le garde MFA; le checkout public est inchangé.

DO $$
DECLARE
  function_identity regprocedure;
BEGIN
  FOR function_identity IN
    SELECT p.oid::regprocedure
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public'
      AND p.prosecdef
      AND p.proname IN (
        'archive_store_before_auth_user_delete',
        'authenticated_mfa_requirement_met',
        'create_order_notification',
        'create_order_status_notification',
        'create_payment_notification',
        'guard_store_premium_settings',
        'guard_store_template_assignment',
        'handle_new_user',
        'has_store_feature',
        'initialize_auth_user',
        'owns_store',
        'rls_auto_enable',
        'update_updated_at'
      )
  LOOP
    EXECUTE format(
      'REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated',
      function_identity
    );
  END LOOP;
END $$;

GRANT EXECUTE ON FUNCTION public.authenticated_mfa_requirement_met()
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.owns_store(uuid)
  TO authenticated;

DROP FUNCTION IF EXISTS public.handle_new_user();

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
