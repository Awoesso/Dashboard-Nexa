-- But: publier store_orders pour les abonnements Realtime utilisés par l’espace commandes.
-- Risque: les événements restent soumis aux droits et à la RLS SELECT de chaque utilisateur.
-- Impact frontend: aucun; les tables déjà publiées ne sont pas modifiées.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'store_orders'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.store_orders';
  END IF;
END;
$$;
