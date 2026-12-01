DO $$
BEGIN
  IF to_regclass('public.products') IS NULL
    OR to_regclass('public.stores') IS NULL
    OR to_regclass('public.orders') IS NULL
    OR to_regclass('public.product_images') IS NULL
    OR to_regclass('public.order_items') IS NULL
    OR to_regclass('public.store_orders') IS NULL THEN
    RAISE EXCEPTION 'Product inventory requires products, stores, orders, product_images, order_items and store_orders';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'order_items'
      AND column_name = 'quantity'
      AND data_type IN ('smallint', 'integer', 'bigint', 'numeric', 'decimal')
  ) THEN
    RAISE EXCEPTION 'order_items.quantity must exist and have a numeric type';
  END IF;
END;
$$;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS product_type text NOT NULL DEFAULT 'physical',
  ADD COLUMN IF NOT EXISTS track_inventory boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS stock_quantity integer NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.products'::regclass
      AND conname = 'products_product_type_valid'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_product_type_valid
      CHECK (product_type IN ('physical', 'digital'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.products'::regclass
      AND conname = 'products_stock_quantity_nonnegative'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_stock_quantity_nonnegative
      CHECK (stock_quantity >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.order_items'::regclass
      AND conname = 'order_items_quantity_positive_integer'
  ) THEN
    ALTER TABLE public.order_items
      ADD CONSTRAINT order_items_quantity_positive_integer
      CHECK (
        quantity IS NOT NULL
        AND quantity::numeric > 0
        AND quantity::numeric <= 2147483647
        AND quantity::numeric = trunc(quantity::numeric)
      );
  END IF;
END;
$$;

ALTER TABLE public.store_orders
  DROP CONSTRAINT IF EXISTS store_orders_order_status_check;
ALTER TABLE public.store_orders
  ADD CONSTRAINT store_orders_order_status_check
  CHECK (order_status IN (
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'returned'
  ));

CREATE TABLE IF NOT EXISTS public.product_stock_movements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_order_id uuid NOT NULL REFERENCES public.store_orders(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  movement_type text NOT NULL CHECK (
    movement_type IN ('sale', 'cancellation_restock', 'return_restock')
  ),
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_stock_movements_order_product_type_unique
    UNIQUE (store_order_id, product_id, movement_type)
);

ALTER TABLE public.product_stock_movements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.product_stock_movements FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.apply_store_order_inventory(
  p_store_order_id uuid,
  p_movement_type text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  store_order public.store_orders%ROWTYPE;
  line record;
  product_row public.products%ROWTYPE;
  sold_quantity integer;
  processed_items integer := 0;
BEGIN
  IF p_movement_type NOT IN ('sale', 'cancellation_restock', 'return_restock') THEN
    RAISE EXCEPTION 'Unsupported inventory movement';
  END IF;

  SELECT * INTO STRICT store_order
  FROM public.store_orders
  WHERE id = p_store_order_id;

  PERFORM 1
  FROM public.order_items AS item
  WHERE item.order_id = store_order.order_id
    AND item.store_id = store_order.store_id
  ORDER BY item.product_id, item.id
  FOR UPDATE;

  FOR line IN
    SELECT item.product_id, sum(item.quantity::numeric) AS quantity
    FROM public.order_items AS item
    WHERE item.order_id = store_order.order_id
      AND item.store_id = store_order.store_id
    GROUP BY item.product_id
    ORDER BY item.product_id
  LOOP
    processed_items := processed_items + 1;

    IF line.product_id IS NULL
      OR line.quantity <= 0
      OR line.quantity <> trunc(line.quantity)
      OR line.quantity > 2147483647 THEN
      RAISE EXCEPTION 'The order contains an invalid product quantity';
    END IF;

    SELECT * INTO product_row
    FROM public.products
    WHERE id = line.product_id
    FOR UPDATE;

    IF NOT FOUND OR product_row.store_id IS DISTINCT FROM store_order.store_id THEN
      RAISE EXCEPTION 'An order item does not belong to this store';
    END IF;

    IF p_movement_type = 'sale' THEN
      IF EXISTS (
        SELECT 1 FROM public.product_stock_movements AS movement
        WHERE movement.store_order_id = store_order.id
          AND movement.product_id = line.product_id
          AND movement.movement_type = 'sale'
      ) OR NOT product_row.track_inventory THEN
        CONTINUE;
      END IF;

      IF product_row.stock_quantity < line.quantity::integer THEN
        RAISE EXCEPTION 'Insufficient stock for product %', line.product_id
          USING ERRCODE = 'check_violation';
      END IF;

      UPDATE public.products
      SET stock_quantity = stock_quantity - line.quantity::integer
      WHERE id = line.product_id;

      INSERT INTO public.product_stock_movements (
        store_order_id, order_id, store_id, product_id, movement_type, quantity
      ) VALUES (
        store_order.id, store_order.order_id, store_order.store_id,
        line.product_id, 'sale', line.quantity::integer
      );
      CONTINUE;
    END IF;

    SELECT movement.quantity INTO sold_quantity
    FROM public.product_stock_movements AS movement
    WHERE movement.store_order_id = store_order.id
      AND movement.product_id = line.product_id
      AND movement.movement_type = 'sale';

    IF NOT FOUND OR EXISTS (
      SELECT 1 FROM public.product_stock_movements AS movement
      WHERE movement.store_order_id = store_order.id
        AND movement.product_id = line.product_id
        AND movement.movement_type IN ('cancellation_restock', 'return_restock')
    ) THEN
      CONTINUE;
    END IF;

    IF product_row.stock_quantity::bigint + sold_quantity > 2147483647 THEN
      RAISE EXCEPTION 'Restocking would exceed the supported stock quantity';
    END IF;

    UPDATE public.products
    SET stock_quantity = stock_quantity + sold_quantity
    WHERE id = line.product_id;

    INSERT INTO public.product_stock_movements (
      store_order_id, order_id, store_id, product_id, movement_type, quantity
    ) VALUES (
      store_order.id, store_order.order_id, store_order.store_id,
      line.product_id, p_movement_type, sold_quantity
    );
  END LOOP;

  IF processed_items = 0 AND p_movement_type = 'sale' THEN
    RAISE EXCEPTION 'Cannot confirm an order without items';
  END IF;
END;
$$;

ALTER FUNCTION public.apply_store_order_inventory(uuid, text) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.apply_store_order_inventory(uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.handle_store_order_inventory()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.order_status IN ('confirmed', 'processing', 'shipped', 'delivered') THEN
      PERFORM public.apply_store_order_inventory(NEW.id, 'sale');
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.order_status IS NOT DISTINCT FROM OLD.order_status THEN
    RETURN NEW;
  END IF;

  IF OLD.order_status = 'pending' AND NEW.order_status = 'confirmed' THEN
    PERFORM public.apply_store_order_inventory(NEW.id, 'sale');
  ELSIF OLD.order_status = 'pending' AND NEW.order_status = 'cancelled' THEN
    NULL;
  ELSIF OLD.order_status IN ('confirmed', 'processing')
    AND NEW.order_status = 'cancelled' THEN
    PERFORM public.apply_store_order_inventory(NEW.id, 'cancellation_restock');
  ELSIF OLD.order_status = 'confirmed' AND NEW.order_status = 'processing' THEN
    NULL;
  ELSIF OLD.order_status = 'processing' AND NEW.order_status = 'shipped' THEN
    NULL;
  ELSIF OLD.order_status = 'shipped' AND NEW.order_status = 'delivered' THEN
    NULL;
  ELSIF OLD.order_status = 'delivered' AND NEW.order_status = 'returned' THEN
    PERFORM public.apply_store_order_inventory(NEW.id, 'return_restock');
  ELSE
    RAISE EXCEPTION 'Invalid order status transition: % -> %',
      OLD.order_status, NEW.order_status;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.handle_store_order_inventory() OWNER TO postgres;
REVOKE ALL ON FUNCTION public.handle_store_order_inventory()
  FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS store_order_inventory_trigger ON public.store_orders;
CREATE TRIGGER store_order_inventory_trigger
AFTER INSERT OR UPDATE OF order_status ON public.store_orders
FOR EACH ROW
EXECUTE FUNCTION public.handle_store_order_inventory();

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS product_images_public_select ON public.product_images;
CREATE POLICY product_images_public_select ON public.product_images
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND product.status = 'published'
        AND store.status = 'active'
    )
    OR EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_images_owner_insert ON public.product_images;
CREATE POLICY product_images_owner_insert ON public.product_images
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_images.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS product_images_owner_delete ON public.product_images;
CREATE POLICY product_images_owner_delete ON public.product_images
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_images.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS product_images_select_scope_guard ON public.product_images;
CREATE POLICY product_images_select_scope_guard ON public.product_images
  AS RESTRICTIVE FOR SELECT TO public
  USING (
    EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND product.status = 'published'
        AND store.status = 'active'
    )
    OR EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id = product_images.product_id
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_images_insert_scope_guard ON public.product_images;
CREATE POLICY product_images_insert_scope_guard ON public.product_images
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_images.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

DROP POLICY IF EXISTS product_images_delete_scope_guard ON public.product_images;
CREATE POLICY product_images_delete_scope_guard ON public.product_images
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.products AS product
    JOIN public.stores AS store ON store.id = product.store_id
    WHERE product.id = product_images.product_id
      AND store.owner_id = (SELECT auth.uid())
  ));

GRANT SELECT ON public.product_images TO anon, authenticated;
GRANT INSERT, DELETE ON public.product_images TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-covers',
  'product-covers',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS product_covers_owner_insert ON storage.objects;
CREATE POLICY product_covers_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-covers'
    AND EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_covers_owner_delete ON storage.objects;
CREATE POLICY product_covers_owner_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-covers'
    AND EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_covers_insert_scope_guard ON storage.objects;
CREATE POLICY product_covers_insert_scope_guard ON storage.objects
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id <> 'product-covers'
    OR EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS product_covers_delete_scope_guard ON storage.objects;
CREATE POLICY product_covers_delete_scope_guard ON storage.objects
  AS RESTRICTIVE FOR DELETE TO authenticated
  USING (
    bucket_id <> 'product-covers'
    OR EXISTS (
      SELECT 1 FROM public.products AS product
      JOIN public.stores AS store ON store.id = product.store_id
      WHERE product.id::text = (storage.foldername(name))[2]
        AND store.owner_id = (SELECT auth.uid())
    )
  );

NOTIFY pgrst, 'reload schema';
