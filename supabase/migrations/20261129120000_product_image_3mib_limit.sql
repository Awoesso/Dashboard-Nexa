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
    RAISE EXCEPTION 'Both product image buckets must exist before updating their limits';
  END IF;
END;
$$;

UPDATE storage.buckets
SET file_size_limit = 3145728,
    allowed_mime_types = ARRAY[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif'
    ]
WHERE id IN ('product-covers', 'product-covers-draft');

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id IN ('product-covers', 'product-covers-draft')
      AND (
        file_size_limit IS DISTINCT FROM 3145728
        OR allowed_mime_types IS DISTINCT FROM ARRAY[
          'image/jpeg',
          'image/png',
          'image/webp',
          'image/gif'
        ]
      )
  ) THEN
    RAISE EXCEPTION 'Product image bucket limits were not applied consistently';
  END IF;
END;
$$;
