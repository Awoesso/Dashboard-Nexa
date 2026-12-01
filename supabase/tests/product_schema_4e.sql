-- Vérifications locales du schéma produits et de l'agrégat marketplace 4E.
\set ON_ERROR_STOP on
BEGIN;

DO $$
DECLARE
  statement text;
  dimension text;
BEGIN
  FOR statement IN
    SELECT format(
      'INSERT INTO public.products (store_id,name,slug,price,status,stock_quantity) VALUES (%L,%L,%L,1,%L,-1)',
      id, 'Invalid stock', 'test-stock-' || gen_random_uuid(), 'draft'
    )
    FROM public.stores
    WHERE owner_id = '00000000-0000-0000-0000-000000000001'
  LOOP
    BEGIN
      EXECUTE statement;
      RAISE EXCEPTION 'negative stock unexpectedly accepted';
    EXCEPTION WHEN check_violation THEN
      RAISE NOTICE 'PASS negative stock rejected';
    END;
  END LOOP;

  BEGIN
    INSERT INTO public.products (store_id,name,slug,price,status,product_type)
    SELECT id,'Invalid type','test-type-' || gen_random_uuid(),1,'draft','service'
    FROM public.stores
    WHERE owner_id = '00000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'invalid product_type unexpectedly accepted';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS invalid product_type rejected';
  END;

  FOREACH dimension IN ARRAY ARRAY['weight', 'length', 'width', 'height'] LOOP
    BEGIN
      EXECUTE format(
        'INSERT INTO public.products (store_id,name,slug,price,status,%I) SELECT id,%L,%L,1,%L,-1 FROM public.stores WHERE owner_id=%L',
        dimension,
        'Invalid ' || dimension,
        'test-' || dimension || '-' || gen_random_uuid(),
        'draft',
        '00000000-0000-0000-0000-000000000001'
      );
      RAISE EXCEPTION 'negative % unexpectedly accepted', dimension;
    EXCEPTION WHEN check_violation THEN
      RAISE NOTICE 'PASS negative % rejected', dimension;
    END;
  END LOOP;
END;
$$;

UPDATE public.store_orders
SET order_status = 'delivered'
WHERE order_id = '40000000-0000-0000-0000-000000000001'
  AND store_id = (
    SELECT id FROM public.stores
    WHERE owner_id = '00000000-0000-0000-0000-000000000001'
  );

SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
DO $$
DECLARE
  visible_rows integer;
  visible_product uuid;
  visible_quantity bigint;
  view_columns integer;
  source_rows integer;
BEGIN
  SELECT count(*), (array_agg(product_id))[1], min(quantity)
  INTO visible_rows, visible_product, visible_quantity
  FROM public.public_product_sales;

  IF visible_rows <> 1
    OR visible_product <> '20000000-0000-0000-0000-000000000001'
    OR visible_quantity <> 1 THEN
    RAISE EXCEPTION 'public_product_sales returned unexpected products or aggregate values';
  END IF;

  SELECT count(*) INTO view_columns
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'public_product_sales';
  IF view_columns <> 2
    OR NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'public_product_sales'
        AND column_name = 'product_id'
    )
    OR NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'public_product_sales'
        AND column_name = 'quantity'
    ) THEN
    RAISE EXCEPTION 'public_product_sales exposes unexpected columns';
  END IF;

  BEGIN
    SELECT count(*) INTO source_rows FROM public.orders;
    IF source_rows <> 0 THEN RAISE EXCEPTION 'anon can read orders'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS anon has no orders access';
  END;

  BEGIN
    SELECT count(*) INTO source_rows FROM public.order_items;
    IF source_rows <> 0 THEN RAISE EXCEPTION 'anon can read order_items'; END IF;
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS anon has no order_items access';
  END;

  RAISE NOTICE 'PASS aggregate view includes only delivered, published, active product totals';
  RAISE NOTICE 'PASS anonymous role reads no orders or order_items';
END;
$$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims =
  '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000002","aal":"aal2"}';
DO $$
DECLARE
  affected integer;
BEGIN
  UPDATE public.products
  SET brand = 'unauthorized',
      sku = 'unauthorized',
      weight = 1,
      length = 1,
      width = 1,
      height = 1,
      options = '{"color":["red"]}',
      product_type = 'digital',
      track_inventory = true,
      stock_quantity = 999
  WHERE id = '20000000-0000-0000-0000-000000000001';
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected <> 0 THEN
    RAISE EXCEPTION 'merchant B changed merchant A product fields';
  END IF;
  RAISE NOTICE 'PASS merchant B cannot update merchant A product metadata';
END;
$$;
RESET ROLE;

ROLLBACK;
