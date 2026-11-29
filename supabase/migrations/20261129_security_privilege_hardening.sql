REVOKE TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.stores, public.products, public.product_images,
    public.product_files, public.store_orders, public.order_items, public.orders
  FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF current_setting('server_version_num')::integer >= 170000 THEN
    EXECUTE
      'REVOKE MAINTAIN ON TABLE public.stores, public.products, public.product_images, ' ||
      'public.product_files, public.store_orders, public.order_items, public.orders ' ||
      'FROM PUBLIC, anon, authenticated';
  END IF;
END;
$$;

DROP POLICY IF EXISTS stores_insert_owner_scope_guard ON public.stores;
CREATE POLICY stores_insert_owner_scope_guard ON public.stores
  AS RESTRICTIVE FOR INSERT TO anon, authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS stores_update_owner_scope_guard ON public.stores;
CREATE POLICY stores_update_owner_scope_guard ON public.stores
  AS RESTRICTIVE FOR UPDATE TO anon, authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS stores_delete_owner_scope_guard ON public.stores;
CREATE POLICY stores_delete_owner_scope_guard ON public.stores
  AS RESTRICTIVE FOR DELETE TO anon, authenticated
  USING (owner_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS products_insert_owner_scope_guard ON public.products;
CREATE POLICY products_insert_owner_scope_guard ON public.products
  AS RESTRICTIVE FOR INSERT TO anon, authenticated
  WITH CHECK (
    store_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.stores AS store
      WHERE store.id = products.store_id
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS products_update_owner_scope_guard ON public.products;
CREATE POLICY products_update_owner_scope_guard ON public.products
  AS RESTRICTIVE FOR UPDATE TO anon, authenticated
  USING (
    store_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.stores AS store
      WHERE store.id = products.store_id
        AND store.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    store_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.stores AS store
      WHERE store.id = products.store_id
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS products_delete_owner_scope_guard ON public.products;
CREATE POLICY products_delete_owner_scope_guard ON public.products
  AS RESTRICTIVE FOR DELETE TO anon, authenticated
  USING (
    store_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.stores AS store
      WHERE store.id = products.store_id
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_images_visibility_scope_guard ON public.product_images;
CREATE POLICY product_images_visibility_scope_guard ON public.product_images
  AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products AS product
      LEFT JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND product.status = 'published'
        AND (product.store_id IS NULL OR store.status = 'active')
    )
    OR EXISTS (
      SELECT 1
      FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND store.owner_id = (SELECT auth.uid())
    )
  );
