-- Tests locaux des gardes d'écriture (migration 20261210000000).
-- À exécuter avec psql sur la base locale uniquement. Tout est annulé en fin de script.
\set ON_ERROR_STOP on
BEGIN;

-- Contexte : vendeur A possède une sous-commande et une notification.
SELECT set_config('role', 'postgres', true);

SELECT 'ordre : le vendeur peut changer le statut' AS test,
       CASE WHEN (
         SELECT has_column_privilege('authenticated', 'public.store_orders', 'order_status', 'UPDATE')
       ) THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

SELECT 'ordre : le vendeur ne peut plus écrire subtotal' AS test,
       CASE WHEN (
         SELECT has_column_privilege('authenticated', 'public.store_orders', 'subtotal', 'UPDATE')
       ) THEN 'ÉCHEC' ELSE 'OK' END AS resultat;

SELECT 'ordre : le vendeur ne peut plus écrire order_id' AS test,
       CASE WHEN (
         SELECT has_column_privilege('authenticated', 'public.store_orders', 'order_id', 'UPDATE')
       ) THEN 'ÉCHEC' ELSE 'OK' END AS resultat;

SELECT 'notification : le vendeur peut changer is_read' AS test,
       CASE WHEN (
         SELECT has_column_privilege('authenticated', 'public.notifications', 'is_read', 'UPDATE')
       ) THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

SELECT 'notification : le contenu n''est plus modifiable' AS test,
       CASE WHEN (
         SELECT has_column_privilege('authenticated', 'public.notifications', 'message', 'UPDATE')
       ) THEN 'ÉCHEC' ELSE 'OK' END AS resultat;

SELECT 'notification : suppression autorisée au destinataire' AS test,
       CASE WHEN EXISTS (
         SELECT 1 FROM pg_policies
         WHERE schemaname = 'public'
           AND tablename = 'notifications'
           AND policyname = 'notifications_recipient_delete'
           AND cmd = 'DELETE'
       ) THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

-- Le trigger bloque bien une modification de montant même en tant que propriétaire
-- de la base, afin de détecter une régression du trigger lui-même.
CREATE FUNCTION pg_temp.expect_failure(statement text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_sqlstate text;
BEGIN
  BEGIN
    EXECUTE statement;
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE;
    IF v_sqlstate = '42501' THEN
      RETURN 'OK';
    END IF;
    RETURN 'ÉCHEC (SQLSTATE attendu 42501, obtenu ' || v_sqlstate || ')';
  END;
  RETURN 'ÉCHEC (aucune erreur levée)';
END;
$$;

GRANT EXECUTE ON FUNCTION pg_temp.expect_failure(text) TO authenticated;

CREATE FUNCTION pg_temp.expect_sqlstate(statement text, expected_sqlstate text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_sqlstate text;
BEGIN
  BEGIN
    EXECUTE statement;
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_sqlstate = RETURNED_SQLSTATE;
    IF v_sqlstate = expected_sqlstate THEN
      RETURN 'OK';
    END IF;
    RETURN 'ÉCHEC (SQLSTATE attendu ' || expected_sqlstate || ', obtenu ' || v_sqlstate || ')';
  END;
  RETURN 'ÉCHEC (aucune erreur levée)';
END;
$$;

GRANT EXECUTE ON FUNCTION pg_temp.expect_sqlstate(text, text) TO authenticated;

SELECT 'trigger : subtotal figé' AS test,
       pg_temp.expect_failure($sql$
         UPDATE public.store_orders SET subtotal = subtotal + 1
         WHERE store_id = (SELECT id FROM public.stores WHERE owner_id = '00000000-0000-0000-0000-000000000001')
       $sql$) AS resultat;

SELECT 'trigger : order_id figé' AS test,
       pg_temp.expect_failure($sql$
         UPDATE public.store_orders SET order_id = gen_random_uuid()
         WHERE store_id = (SELECT id FROM public.stores WHERE owner_id = '00000000-0000-0000-0000-000000000001')
       $sql$) AS resultat;

SELECT 'trigger : contenu de notification figé' AS test,
       pg_temp.expect_failure($sql$
         UPDATE public.notifications SET message = 'contenu altéré'
         WHERE recipient_id = '00000000-0000-0000-0000-000000000001'
       $sql$) AS resultat;

SELECT s.owner_id::text AS owner_id
FROM public.products p
JOIN public.stores s ON s.id = p.store_id
WHERE p.id = '20000000-0000-0000-0000-000000000001'
\gset

SELECT set_config('test.owner_id', :'owner_id', true);

SELECT 'trigger : compteurs produit figés pour le client' AS test,
       pg_temp.expect_failure($sql$
         DO $do$
         BEGIN
           SET LOCAL ROLE authenticated;
           PERFORM set_config(
             'request.jwt.claims',
             json_build_object('sub', current_setting('test.owner_id'), 'role', 'authenticated')::text,
             true
           );
           UPDATE public.products SET sales_count = 999
           WHERE store_id = (
             SELECT id FROM public.stores
             WHERE owner_id = '00000000-0000-0000-0000-000000000001'
           );
         END
         $do$;
       $sql$) AS resultat;

-- Stock : un produit suivi ne peut pas être survendu.
UPDATE public.products
SET track_inventory = true, stock_quantity = 1
WHERE id = '20000000-0000-0000-0000-000000000001';

SELECT 'stock : refus de la survente' AS test,
       pg_temp.expect_sqlstate($sql$
         INSERT INTO public.order_items (order_id, product_id, product_name, store_id, quantity, unit_price)
         VALUES (
           '40000000-0000-0000-0000-000000000001',
           '20000000-0000-0000-0000-000000000001',
           'Produit test',
           (SELECT store_id FROM public.products WHERE id = '20000000-0000-0000-0000-000000000001'),
           2,
           1500
         )
       $sql$, '23514') AS resultat;

-- 5. Checkout idempotent et rate limiting (migration 20261211000000) ---------

-- Produit publié de la boutique A active, issu du seed local.
UPDATE public.products
SET stock_quantity = 100
WHERE id = '20000000-0000-0000-0000-000000000001';

SELECT public.create_multivendor_order(
  'Client test', '+22890000000', 'Rue du test',
  '[{"product_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
  'Lomé', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
) AS checkout_first \gset

SELECT public.create_multivendor_order(
  'Client test', '+22890000000', 'Rue du test',
  '[{"product_id":"20000000-0000-0000-0000-000000000001","quantity":3}]'::jsonb,
  'Lomé', NULL, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
) AS checkout_replay \gset

SELECT 'checkout : même clé => même commande' AS test,
       CASE WHEN :'checkout_first' = :'checkout_replay' THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

SELECT 'checkout : une seule commande pour la clé A' AS test,
       CASE WHEN (
         SELECT count(*) FROM public.orders
         WHERE idempotency_key = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
       ) = 1 THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

SELECT 'checkout : le rejeu ne duplique pas les lignes' AS test,
       CASE WHEN (
         SELECT count(*) FROM public.order_items WHERE order_id = :'checkout_first'
       ) = 1 THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

SELECT public.create_multivendor_order(
  'Client test', '+22890000000', 'Rue du test',
  '[{"product_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
  'Lomé', NULL, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
) AS checkout_second \gset

SELECT 'checkout : clés différentes => deux commandes' AS test,
       CASE WHEN :'checkout_first' <> :'checkout_second' THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

SELECT 'checkout : la contrainte UNIQUE existe' AS test,
       CASE WHEN EXISTS (
         SELECT 1 FROM pg_indexes
         WHERE schemaname = 'public'
           AND tablename = 'orders'
           AND indexname = 'orders_idempotency_key_key'
           AND indexdef ILIKE '%unique%'
       ) THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

-- Rate limiting : 5 créations autorisées, la 6e est refusée (code 53400).
-- On repart d'un compteur vierge pour ne pas dépendre des appels précédents.
DELETE FROM public.checkout_rate_limit;

DO $$
DECLARE
  v_index integer;
  v_blocked boolean := false;
BEGIN
  FOR v_index IN 1..5 LOOP
    PERFORM public.create_multivendor_order(
      'Client test', '+22890000000', 'Rue du test',
      '[{"product_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
      'Lomé', NULL, gen_random_uuid()
    );
  END LOOP;

  BEGIN
    PERFORM public.create_multivendor_order(
      'Client test', '+22890000000', 'Rue du test',
      '[{"product_id":"20000000-0000-0000-0000-000000000001","quantity":1}]'::jsonb,
      'Lomé', NULL, gen_random_uuid()
    );
  EXCEPTION WHEN SQLSTATE '53400' THEN
    v_blocked := true;
  END;

  IF v_blocked THEN
    RAISE NOTICE 'OK : la 6e création dans la minute est refusée';
  ELSE
    RAISE WARNING 'ÉCHEC : la 6e création aurait dû être refusée';
  END IF;
END;
$$;

SELECT 'checkout : compteur de rate limit alimenté' AS test,
       CASE WHEN (
         SELECT count(*) FROM public.checkout_rate_limit
       ) > 0 THEN 'OK' ELSE 'ÉCHEC' END AS resultat;

ROLLBACK;
