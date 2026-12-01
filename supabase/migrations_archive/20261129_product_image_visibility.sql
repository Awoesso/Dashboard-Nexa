DO $$
BEGIN
  IF to_regclass('public.product_images') IS NULL
     OR to_regclass('public.products') IS NULL
     OR to_regclass('public.stores') IS NULL
     OR to_regclass('storage.objects') IS NULL THEN
    RAISE EXCEPTION 'Product image visibility prerequisites are missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_class
    WHERE oid = to_regclass('storage.objects')
      AND relrowsecurity
  ) THEN
    RAISE EXCEPTION 'Storage object RLS must be enabled';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_class
    WHERE oid = to_regclass('public.product_images')
      AND relrowsecurity
  ) THEN
    RAISE EXCEPTION 'Product image row-level security must be enabled';
  END IF;
END;
$$;

ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS storage_bucket text NOT NULL DEFAULT 'product-covers';

ALTER TABLE public.product_images
  ALTER COLUMN storage_bucket SET DEFAULT 'product-covers',
  ALTER COLUMN storage_bucket SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.product_images'::regclass
      AND conname = 'product_images_storage_bucket_check'
  ) THEN
    ALTER TABLE public.product_images
      ADD CONSTRAINT product_images_storage_bucket_check
      CHECK (storage_bucket IN ('product-covers', 'product-covers-draft'))
      NOT VALID;
  END IF;
END;
$$;

ALTER TABLE public.product_images
  VALIDATE CONSTRAINT product_images_storage_bucket_check;

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES
  (
    'product-covers',
    'product-covers',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'product-covers-draft',
    'product-covers-draft',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  )
ON CONFLICT (id) DO UPDATE
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ];

GRANT UPDATE (storage_bucket) ON TABLE public.product_images TO authenticated;

DROP POLICY IF EXISTS vendorshell_product_images_owner_update
  ON public.product_images;
CREATE POLICY vendorshell_product_images_owner_update
  ON public.product_images
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND store.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS vendorshell_product_images_visibility_scope_guard
  ON public.product_images;
CREATE POLICY vendorshell_product_images_visibility_scope_guard
  ON public.product_images
  AS RESTRICTIVE FOR SELECT TO public
  USING (
    EXISTS (
      SELECT 1
      FROM public.products AS product
      LEFT JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND (
          store.owner_id = (SELECT auth.uid())
          OR (
            product.status = 'published'
            AND store.status = 'active'
          )
        )
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_owner_select
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_owner_select
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'product-covers'
    AND cardinality(storage.foldername(name)) = 2
    AND (storage.foldername(name))[1] = 'products'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_private_owner_insert
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_private_owner_insert
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-covers'
    AND cardinality(storage.foldername(name)) = 2
    AND (storage.foldername(name))[1] = 'products'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_private_owner_delete
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_private_owner_delete
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-covers'
    AND cardinality(storage.foldername(name)) = 2
    AND (storage.foldername(name))[1] = 'products'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_private_owner_scope_guard
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_private_owner_scope_guard
  ON storage.objects
  AS RESTRICTIVE FOR ALL TO public
  USING (
    bucket_id <> 'product-covers'
    OR (
      cardinality(storage.foldername(name)) = 2
      AND (storage.foldername(name))[1] = 'products'
      AND EXISTS (
        SELECT 1
        FROM public.products AS product
        JOIN public.stores AS store ON store.id = product.store_id
        WHERE product.id::text = (storage.foldername(name))[2]
          AND store.owner_id = (SELECT auth.uid())
      )
    )
  )
  WITH CHECK (
    bucket_id <> 'product-covers'
    OR (
      cardinality(storage.foldername(name)) = 2
      AND (storage.foldername(name))[1] = 'products'
      AND EXISTS (
        SELECT 1
        FROM public.products AS product
        JOIN public.stores AS store ON store.id = product.store_id
        WHERE product.id::text = (storage.foldername(name))[2]
          AND store.owner_id = (SELECT auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_draft_owner_insert
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_draft_owner_insert
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-covers-draft'
    AND cardinality(storage.foldername(name)) = 2
    AND (storage.foldername(name))[1] = 'products'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_draft_owner_select
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_draft_owner_select
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'product-covers-draft'
    AND cardinality(storage.foldername(name)) = 2
    AND (storage.foldername(name))[1] = 'products'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_draft_owner_delete
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_draft_owner_delete
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-covers-draft'
    AND cardinality(storage.foldername(name)) = 2
    AND (storage.foldername(name))[1] = 'products'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS vendorshell_product_covers_draft_owner_scope_guard
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_draft_owner_scope_guard
  ON storage.objects
  AS RESTRICTIVE FOR ALL TO public
  USING (
    bucket_id <> 'product-covers-draft'
    OR (
      cardinality(storage.foldername(name)) = 2
      AND (storage.foldername(name))[1] = 'products'
      AND EXISTS (
        SELECT 1
        FROM public.products AS product
        JOIN public.stores AS store ON store.id = product.store_id
        WHERE product.id::text = (storage.foldername(name))[2]
          AND store.owner_id = (SELECT auth.uid())
      )
    )
  )
  WITH CHECK (
    bucket_id <> 'product-covers-draft'
    OR (
      cardinality(storage.foldername(name)) = 2
      AND (storage.foldername(name))[1] = 'products'
      AND EXISTS (
        SELECT 1
        FROM public.products AS product
        JOIN public.stores AS store ON store.id = product.store_id
        WHERE product.id::text = (storage.foldername(name))[2]
          AND store.owner_id = (SELECT auth.uid())
      )
    )
  );
