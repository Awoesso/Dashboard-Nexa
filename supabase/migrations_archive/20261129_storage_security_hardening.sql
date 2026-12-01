DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_class
    WHERE oid = to_regclass('storage.objects')
      AND relrowsecurity
  ) THEN
    RAISE EXCEPTION 'Storage object RLS must be enabled before hardening Storage policies';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'product-covers'
      AND public IS TRUE
  ) THEN
    RAISE EXCEPTION 'Expected existing public product-covers bucket';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'product-files'
      AND public IS FALSE
  ) THEN
    RAISE EXCEPTION 'Expected existing private product-files bucket';
  END IF;
END;
$$;

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ]
WHERE id = 'product-covers';

UPDATE storage.buckets
SET file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed',
      'image/jpeg',
      'image/png',
      'image/webp',
      'text/plain'
    ]
WHERE id = 'product-files';

DROP POLICY IF EXISTS vendorshell_product_covers_owner_insert
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_owner_insert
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

DROP POLICY IF EXISTS vendorshell_product_covers_owner_delete
  ON storage.objects;
CREATE POLICY vendorshell_product_covers_owner_delete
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

DROP POLICY IF EXISTS vendorshell_product_covers_owner_scope_guard
  ON storage.objects;
-- Restrictive policies narrow permissive policies; they do not grant access.
-- Public object URLs remain public because product-covers is a public bucket.
CREATE POLICY vendorshell_product_covers_owner_scope_guard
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

DROP POLICY IF EXISTS vendorshell_product_files_owner_insert
  ON storage.objects;
CREATE POLICY vendorshell_product_files_owner_insert
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-files'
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

DROP POLICY IF EXISTS vendorshell_product_files_owner_delete
  ON storage.objects;
CREATE POLICY vendorshell_product_files_owner_delete
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-files'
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

DROP POLICY IF EXISTS vendorshell_product_files_owner_scope_guard
  ON storage.objects;
-- Keep every existing Storage policy within the owning product's exact path.
CREATE POLICY vendorshell_product_files_owner_scope_guard
  ON storage.objects
  AS RESTRICTIVE FOR ALL TO public
  USING (
    bucket_id <> 'product-files'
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
    bucket_id <> 'product-files'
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
