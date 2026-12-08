\set ON_ERROR_STOP on
BEGIN;

INSERT INTO public.product_images (
  product_id, storage_path, storage_bucket, sort_order
)
VALUES (
  '20000000-0000-0000-0000-000000000003',
  'products/20000000-0000-0000-0000-000000000003/limit-isolation.webp',
  'product-covers-draft',
  0
);

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims =
  '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001","aal":"aal2"}';

DO $$
DECLARE
  inserted_count integer;
  fifth_rejected boolean := false;
  product_a uuid := '20000000-0000-0000-0000-000000000001';
  product_b uuid := '20000000-0000-0000-0000-000000000002';
BEGIN
  FOR image_number IN 1..3 LOOP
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
  IF inserted_count <> 4 THEN
    RAISE EXCEPTION 'the fourth product image was not accepted';
  END IF;
  RAISE NOTICE 'PASS fourth image accepted';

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
      'products/20000000-0000-0000-0000-000000000002/limit-test-5.webp',
      'product-covers-draft',
      4
    );
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM <> 'Un produit ne peut pas contenir plus de 4 images.' THEN
      RAISE;
    END IF;
    fifth_rejected := true;
  END;

  IF NOT fifth_rejected THEN
    RAISE EXCEPTION 'the fifth product image was unexpectedly accepted';
  END IF;
  RAISE NOTICE 'PASS fifth image rejected with explicit error';
END;
$$;

RESET ROLE;

ALTER TABLE public.product_images
  DISABLE TRIGGER product_images_limit_before_insert;
INSERT INTO public.product_images (
  product_id, storage_path, storage_bucket, sort_order
)
VALUES
  (
    '20000000-0000-0000-0000-000000000002',
    'products/20000000-0000-0000-0000-000000000002/legacy-image-4.webp',
    'product-covers-draft',
    4
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'products/20000000-0000-0000-0000-000000000002/legacy-image-5.webp',
    'product-covers-draft',
    5
  );
ALTER TABLE public.product_images
  ENABLE TRIGGER product_images_limit_before_insert;

SET LOCAL ROLE authenticated;

DO $$
DECLARE
  inserted_count integer;
  deleted_count integer;
  legacy_add_rejected boolean := false;
  still_over_limit_rejected boolean := false;
  first_image_path text;
  product_b uuid := '20000000-0000-0000-0000-000000000002';
BEGIN
  SELECT count(*) INTO inserted_count
  FROM public.product_images
  WHERE product_id = product_b;
  IF inserted_count <> 6 THEN
    RAISE EXCEPTION 'legacy image fixture does not contain six images';
  END IF;

  BEGIN
    INSERT INTO public.product_images (
      product_id, storage_path, storage_bucket, sort_order
    )
    VALUES (
      product_b,
      'products/20000000-0000-0000-0000-000000000002/legacy-rejected.webp',
      'product-covers-draft',
      6
    );
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM <> 'Un produit ne peut pas contenir plus de 4 images.' THEN
      RAISE;
    END IF;
    legacy_add_rejected := true;
  END;

  IF NOT legacy_add_rejected THEN
    RAISE EXCEPTION 'an image was added to a product with six legacy images';
  END IF;

  DELETE FROM public.product_images
  WHERE product_id = product_b
    AND storage_path =
      'products/20000000-0000-0000-0000-000000000002/legacy-image-5.webp';
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  IF deleted_count <> 1 THEN
    RAISE EXCEPTION 'could not remove an image from the legacy product';
  END IF;

  BEGIN
    INSERT INTO public.product_images (
      product_id, storage_path, storage_bucket, sort_order
    )
    VALUES (
      product_b,
      'products/20000000-0000-0000-0000-000000000002/still-rejected.webp',
      'product-covers-draft',
      6
    );
  EXCEPTION WHEN check_violation THEN
    IF SQLERRM <> 'Un produit ne peut pas contenir plus de 4 images.' THEN
      RAISE;
    END IF;
    still_over_limit_rejected := true;
  END;

  IF NOT still_over_limit_rejected THEN
    RAISE EXCEPTION 'an image was added while the legacy product still had five';
  END IF;

  DELETE FROM public.product_images
  WHERE product_id = product_b
    AND storage_path IN (
      'products/20000000-0000-0000-0000-000000000002/legacy-image-4.webp',
      'products/20000000-0000-0000-0000-000000000002/limit-test-3.webp'
    );
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  IF deleted_count <> 2 THEN
    RAISE EXCEPTION 'could not reduce the legacy product below four images';
  END IF;

  INSERT INTO public.product_images (
    product_id, storage_path, storage_bucket, sort_order
  )
  VALUES (
    product_b,
    'products/20000000-0000-0000-0000-000000000002/replacement.webp',
    'product-covers-draft',
    3
  );

  SELECT count(*) INTO inserted_count
  FROM public.product_images
  WHERE product_id = product_b;
  IF inserted_count <> 4 THEN
    RAISE EXCEPTION 'delete-then-add replacement did not preserve the four-image limit';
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

  RAISE NOTICE 'PASS legacy images can be removed but not added above four';
  RAISE NOTICE 'PASS delete-then-add replacement retains four images and cover order';
END;
$$;

RESET ROLE;

DO $$
DECLARE
  inserted_count integer;
  same_merchant_count integer;
BEGIN
  SELECT count(*) INTO inserted_count
  FROM public.product_images
  WHERE product_id = '20000000-0000-0000-0000-000000000003'
    AND storage_path =
      'products/20000000-0000-0000-0000-000000000003/limit-isolation.webp';
  IF inserted_count <> 1 THEN
    RAISE EXCEPTION 'images on another merchant product were affected by the limit';
  END IF;

  SELECT count(*) INTO same_merchant_count
  FROM public.product_images
  WHERE product_id = '20000000-0000-0000-0000-000000000001';
  IF same_merchant_count <> 2 THEN
    RAISE EXCEPTION 'images on a different product were affected by the limit';
  END IF;

  RAISE NOTICE 'PASS per-product limit does not affect a different merchant';
END;
$$;

ROLLBACK;
