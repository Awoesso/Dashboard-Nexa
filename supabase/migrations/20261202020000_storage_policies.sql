-- But: restreindre les quatre buckets Storage aux propriétaires et aux chemins produits validés.
-- Risque: supprimer une policy existante peut bloquer un flux jusqu'à vérification.
-- Impact frontend: uploads avatars, images, fichiers numériques gardent les mêmes buckets.

INSERT INTO storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
VALUES
('product-covers','product-covers',true,3145728,ARRAY['image/jpeg','image/png','image/webp','image/gif']),
('product-covers-draft','product-covers-draft',false,3145728,ARRAY['image/jpeg','image/png','image/webp','image/gif']),
('product-files','product-files',false,52428800,ARRAY['application/pdf','application/zip','application/x-zip-compressed','application/epub+zip','audio/mpeg','video/mp4']),
('avatars','avatars',true,2097152,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET
 public=EXCLUDED.public,
 file_size_limit=EXCLUDED.file_size_limit,
 allowed_mime_types=EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS product_covers_owner_insert ON storage.objects;
CREATE POLICY product_covers_owner_insert ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
 bucket_id='product-covers'
 AND cardinality(storage.foldername(storage.objects.name))=2
 AND (storage.foldername(storage.objects.name))[1]='products'
 AND EXISTS (
  SELECT 1 FROM public.products p JOIN public.stores s ON s.id=p.store_id
  WHERE p.id::text=(storage.foldername(storage.objects.name))[2]
    AND s.owner_id=(SELECT auth.uid())
 )
);

DROP POLICY IF EXISTS product_covers_owner_delete ON storage.objects;
CREATE POLICY product_covers_owner_delete ON storage.objects
FOR DELETE TO authenticated
USING (
 bucket_id='product-covers'
 AND cardinality(storage.foldername(storage.objects.name))=2
 AND (storage.foldername(storage.objects.name))[1]='products'
 AND EXISTS (
  SELECT 1 FROM public.products p JOIN public.stores s ON s.id=p.store_id
  WHERE p.id::text=(storage.foldername(storage.objects.name))[2]
    AND s.owner_id=(SELECT auth.uid())
 )
);

DROP POLICY IF EXISTS product_covers_draft_owner_all ON storage.objects;
CREATE POLICY product_covers_draft_owner_all ON storage.objects
FOR ALL TO authenticated
USING (
 bucket_id='product-covers-draft'
 AND cardinality(storage.foldername(storage.objects.name))=2
 AND (storage.foldername(storage.objects.name))[1]='products'
 AND EXISTS (
  SELECT 1 FROM public.products p JOIN public.stores s ON s.id=p.store_id
  WHERE p.id::text=(storage.foldername(storage.objects.name))[2]
    AND s.owner_id=(SELECT auth.uid())
 )
)
WITH CHECK (
 bucket_id='product-covers-draft'
 AND cardinality(storage.foldername(storage.objects.name))=2
 AND (storage.foldername(storage.objects.name))[1]='products'
 AND EXISTS (
  SELECT 1 FROM public.products p JOIN public.stores s ON s.id=p.store_id
  WHERE p.id::text=(storage.foldername(storage.objects.name))[2]
    AND s.owner_id=(SELECT auth.uid())
 )
);

DROP POLICY IF EXISTS product_files_owner_all ON storage.objects;
CREATE POLICY product_files_owner_all ON storage.objects
FOR ALL TO authenticated
USING (
 bucket_id='product-files'
 AND cardinality(storage.foldername(storage.objects.name))=2
 AND (storage.foldername(storage.objects.name))[1]='products'
 AND EXISTS (
  SELECT 1 FROM public.products p JOIN public.stores s ON s.id=p.store_id
  WHERE p.id::text=(storage.foldername(storage.objects.name))[2]
    AND s.owner_id=(SELECT auth.uid())
 )
)
WITH CHECK (
 bucket_id='product-files'
 AND cardinality(storage.foldername(storage.objects.name))=2
 AND (storage.foldername(storage.objects.name))[1]='products'
 AND EXISTS (
  SELECT 1 FROM public.products p JOIN public.stores s ON s.id=p.store_id
  WHERE p.id::text=(storage.foldername(storage.objects.name))[2]
    AND s.owner_id=(SELECT auth.uid())
 )
);

DROP POLICY IF EXISTS avatars_owner_insert ON storage.objects;
CREATE POLICY avatars_owner_insert ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
 bucket_id='avatars'
 AND cardinality(storage.foldername(storage.objects.name))>=1
 AND (storage.foldername(storage.objects.name))[1]=(SELECT auth.uid())::text
);

DROP POLICY IF EXISTS avatars_owner_delete ON storage.objects;
CREATE POLICY avatars_owner_delete ON storage.objects
FOR DELETE TO authenticated
USING (
 bucket_id='avatars'
 AND cardinality(storage.foldername(storage.objects.name))>=1
 AND (storage.foldername(storage.objects.name))[1]=(SELECT auth.uid())::text
);
