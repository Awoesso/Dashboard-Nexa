DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'product-covers'
  ) OR NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'product-covers-draft'
  ) THEN
    RAISE EXCEPTION 'Both product image buckets must exist before privatization';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_class
    WHERE oid = to_regclass('storage.objects')
      AND relrowsecurity
  ) THEN
    RAISE EXCEPTION 'Storage object RLS must be enabled';
  END IF;
END;
$$;

UPDATE storage.buckets
SET public = false
WHERE id IN ('product-covers', 'product-covers-draft');

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id IN ('product-covers', 'product-covers-draft')
      AND public IS DISTINCT FROM false
  ) THEN
    RAISE EXCEPTION 'Product image buckets must both be private';
  END IF;
END;
$$;
