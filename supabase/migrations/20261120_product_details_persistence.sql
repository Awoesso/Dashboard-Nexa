DO $$
BEGIN
  IF to_regclass('public.products') IS NULL OR to_regclass('public.stores') IS NULL THEN
    RAISE EXCEPTION 'Product detail persistence requires products and stores';
  END IF;
END;
$$;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS brand text,
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS weight numeric,
  ADD COLUMN IF NOT EXISTS length numeric,
  ADD COLUMN IF NOT EXISTS width numeric,
  ADD COLUMN IF NOT EXISTS height numeric,
  ADD COLUMN IF NOT EXISTS options jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.products'::regclass
      AND conname = 'products_shipping_dimensions_nonnegative'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_shipping_dimensions_nonnegative
      CHECK (
        (weight IS NULL OR weight >= 0)
        AND (length IS NULL OR length >= 0)
        AND (width IS NULL OR width >= 0)
        AND (height IS NULL OR height >= 0)
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.products'::regclass
      AND conname = 'products_options_object'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_options_object
      CHECK (jsonb_typeof(options) = 'object') NOT VALID;
  END IF;
END;
$$;

CREATE TABLE IF NOT EXISTS public.product_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  file_size bigint NOT NULL CHECK (file_size >= 0),
  mime_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.product_files
  ADD COLUMN IF NOT EXISTS file_name text,
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS file_size bigint,
  ADD COLUMN IF NOT EXISTS mime_type text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.product_files'::regclass
      AND conname = 'product_files_product_id_fkey'
  ) THEN
    ALTER TABLE public.product_files
      ADD CONSTRAINT product_files_product_id_fkey
      FOREIGN KEY (product_id) REFERENCES public.products(id)
      ON DELETE CASCADE NOT VALID;
  END IF;
END;
$$;

ALTER TABLE public.product_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_files FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON public.product_files TO authenticated;

DROP POLICY IF EXISTS product_files_owner_select ON public.product_files;
CREATE POLICY product_files_owner_select ON public.product_files
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_files.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS product_files_owner_insert ON public.product_files;
CREATE POLICY product_files_owner_insert ON public.product_files
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1
    FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_files.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS product_files_owner_delete ON public.product_files;
CREATE POLICY product_files_owner_delete ON public.product_files
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1
    FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_files.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS product_files_scope_guard ON public.product_files;
CREATE POLICY product_files_scope_guard ON public.product_files
  AS RESTRICTIVE FOR ALL TO public
  USING (EXISTS (
    SELECT 1
    FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_files.product_id
      AND store.owner_id = (SELECT auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1
    FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_files.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-files',
  'product-files',
  false,
  52428800,
  ARRAY[
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed',
      'image/jpeg',
      'image/png',
      'image/webp',
      'text/plain'
    ];

DROP POLICY IF EXISTS product_files_owner_storage_select ON storage.objects;
CREATE POLICY product_files_owner_storage_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'product-files'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_files_owner_storage_insert ON storage.objects;
CREATE POLICY product_files_owner_storage_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-files'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_files_owner_storage_delete ON storage.objects;
CREATE POLICY product_files_owner_storage_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-files'
    AND EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_files_storage_scope_guard ON storage.objects;
CREATE POLICY product_files_storage_scope_guard ON storage.objects
  AS RESTRICTIVE FOR ALL TO public
  USING (
    bucket_id <> 'product-files'
    OR EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    bucket_id <> 'product-files'
    OR EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

NOTIFY pgrst, 'reload schema';
