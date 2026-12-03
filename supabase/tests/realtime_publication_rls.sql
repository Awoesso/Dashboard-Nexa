\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
  missing_tables text[];
BEGIN
  SELECT array_agg(expected.table_name ORDER BY expected.table_name)
  INTO missing_tables
  FROM unnest(ARRAY[
    'notifications',
    'order_items',
    'orders',
    'products',
    'store_orders'
  ]) AS expected(table_name)
  WHERE NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_publication_tables AS published
    WHERE published.pubname = 'supabase_realtime'
      AND published.schemaname = 'public'
      AND published.tablename = expected.table_name
  );

  IF missing_tables IS NOT NULL THEN
    RAISE EXCEPTION 'Realtime publication is missing watched tables: %',
      missing_tables;
  END IF;
END;
$$;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims =
  '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000002","aal":"aal2"}';

DO $$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows
  FROM public.store_orders
  WHERE order_id = '40000000-0000-0000-0000-000000000001'
    AND store_id = (
      SELECT id
      FROM public.stores
      WHERE owner_id = '00000000-0000-0000-0000-000000000001'
    );

  IF visible_rows <> 0 THEN
    RAISE EXCEPTION 'merchant B can read merchant A store_orders';
  END IF;
  RAISE NOTICE 'PASS merchant B cannot see merchant A store_orders via SELECT RLS';
END;
$$;

RESET ROLE;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims =
  '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001","aal":"aal2"}';

DO $$
DECLARE
  visible_rows integer;
BEGIN
  SELECT count(*) INTO visible_rows
  FROM public.store_orders
  WHERE order_id = '40000000-0000-0000-0000-000000000001'
    AND store_id = (
      SELECT id
      FROM public.stores
      WHERE owner_id = '00000000-0000-0000-0000-000000000001'
    );

  IF visible_rows = 0 THEN
    RAISE EXCEPTION 'merchant A cannot read its own store_orders';
  END IF;
  RAISE NOTICE 'PASS merchant A can read its own store_orders';
END;
$$;

RESET ROLE;
ROLLBACK;
