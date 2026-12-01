-- But: aligner les colonnes image/fichier avec le frontend sans perte de données.
-- Risque: les anciens chemins peuvent devenir incompatibles si file_path n'est pas repris.
-- Impact frontend: product_files utilise storage_path; product_images utilise storage_bucket.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='product_files' AND column_name='file_path'
  ) THEN
    ALTER TABLE public.product_files
      RENAME COLUMN file_path TO storage_path;
  ELSE
    ALTER TABLE public.product_files
      ADD COLUMN IF NOT EXISTS storage_path text;
  END IF;
END $$;

ALTER TABLE public.product_files
  ALTER COLUMN storage_path SET NOT NULL;

ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS storage_bucket text NOT NULL DEFAULT 'product-covers';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid='public.product_images'::regclass
      AND conname='product_images_storage_bucket_check'
  ) THEN
    ALTER TABLE public.product_images
      ADD CONSTRAINT product_images_storage_bucket_check
      CHECK (storage_bucket IN ('product-covers','product-covers-draft'))
      NOT VALID;
  END IF;
END $$;
ALTER TABLE public.product_images VALIDATE CONSTRAINT product_images_storage_bucket_check;

CREATE INDEX IF NOT EXISTS product_images_product_sort_idx
  ON public.product_images(product_id, sort_order);
