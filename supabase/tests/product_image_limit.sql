\set ON_ERROR_STOP on
BEGIN;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims =
  '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001","aal":"aal2"}';

DO $$
DECLARE
  inserted_count integer;
  deleted_count integer;
  seventh_rejected boolean := false;
  first_image_path text;
  product_a uuid := '20000000-0000-0000-0000-000000000001';
  product_b uuid := '20000000-0000-0000-0000-000000000002';
BEGIN
  FOR image_number IN 1..5 LOOP
    INSERT INTO public.product_images (
      product_id, storage_path, storage_bucket, sort_order
    )
    VALUES (
      product_b,
      'products/20000000-0000-0000-0000-000000000002/limit-test-' || image_number || '.webp',
      'product-covers-draft',
      image_number
    );
  END LOOP;

  SELECT count(*) INTO inserted_count
  FROM public.product_images
  WHERE product_id = product_b;
  IF inserted_count <> 6 THEN
    RAISE EXCEPTION 'the sixth product image was not accepted';
  END IF;
  RAISE NOTICE 'PASS sixth image accepted';

  INSERT INTO public.product_images (
    product_id, storage_path, storage_bucket, sort_order
  )
  VALUES (
    product_a,
    'products/20000000-0000-0000-0000-000000000001/independent-product.webp',
    'product-covers',
    1
  );

  BEGIN
    INSERT INTO public.product_images (
      product_id, storage_path, storage_bucket, sort_order
    )
    VALUES (
      product_b,
      'products/20000000-0000-0000-0000-000000000002/limit-test-7.webp',
      'product-covers-draft',
      6
    );
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM <> 'Un produit ne peut pas contenir plus de 6 images.' THEN
      RAISE;
    END IF;
    seventh_rejected := true;
  END;

  IF NOT seventh_rejected THEN
    RAISE EXCEPTION 'the seventh product image was unexpectedly accepted';
  END IF;
  RAISE NOTICE 'PASS seventh image rejected with explicit error';

  DELETE FROM public.product_images
  WHERE product_id = product_b
    AND storage_path =
      'products/20000000-0000-0000-0000-000000000002/limit-test-3.webp';
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  IF deleted_count <> 1 THEN
    RAISE EXCEPTION 'could not remove the image selected for replacement';
  END IF;

  INSERT INTO public.product_images (
    product_id, storage_path, storage_bucket, sort_order
  )
  VALUES (
    product_b,
    'products/20000000-0000-0000-0000-000000000002/replacement.webp',
    'product-covers-draft',
    6
  );

  SELECT count(*) INTO inserted_count
  FROM public.product_images
  WHERE product_id = product_b;
  IF inserted_count <> 6 THEN
    RAISE EXCEPTION 'delete-then-add replacement did not preserve the six-image limit';
  END IF;

  SELECT storage_path INTO first_image_path
  FROM public.product_images
  WHERE product_id = product_b
  ORDER BY sort_order, created_at
  LIMIT 1;
  IF first_image_path <>
    'products/20000000-0000-0000-0000-000000000002/draft.webp' THEN
    RAISE EXCEPTION 'the cover image order changed during replacement';
  END IF;

  SELECT count(*) INTO inserted_count
  FROM public.product_images
  WHERE product_id = product_a;
  IF inserted_count <> 2 THEN
    RAISE EXCEPTION 'images on another product were affected by the limit';
  END IF;

  RAISE NOTICE 'PASS delete-then-add replacement retains six images and cover order';
  RAISE NOTICE 'PASS per-product limit does not affect a different product';
END;
$$;

RESET ROLE;
ROLLBACK;
