-- But: aligner les colonnes produits utilisées par le frontend et exposer uniquement les ventes agrégées livrées.
-- Risque: les contraintes rejettent les valeurs de stock, type et dimensions invalides; la vue utilise les privilèges de son propriétaire pour agréger.
-- Impact: ajoute des métadonnées produit et une vue publique sans données de commande ou de client; aucun stock n'est décrémenté ici.

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS brand text,
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS weight numeric,
  ADD COLUMN IF NOT EXISTS length numeric,
  ADD COLUMN IF NOT EXISTS width numeric,
  ADD COLUMN IF NOT EXISTS height numeric,
  ADD COLUMN IF NOT EXISTS options jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS product_type text NOT NULL DEFAULT 'physical',
  ADD COLUMN IF NOT EXISTS track_inventory boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS stock_quantity integer NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.products'::regclass
      AND conname = 'products_product_type_check'
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_product_type_check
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
      );
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS products_store_sku_idx
  ON public.products (store_id, sku)
  WHERE sku IS NOT NULL;

-- A standard owner-rights view can read its source tables despite their RLS.
-- Its definition therefore filters to public products and exposes aggregate
-- quantities only; anon receives no new privileges on either source table.
CREATE OR REPLACE VIEW public.public_product_sales
  WITH (security_barrier = true)
AS
SELECT item.product_id, sum(item.quantity)::bigint AS quantity
FROM public.order_items AS item
JOIN public.store_orders AS store_order
  ON store_order.order_id = item.order_id
 AND store_order.store_id = item.store_id
JOIN public.products AS product
  ON product.id = item.product_id
 AND product.store_id = store_order.store_id
JOIN public.stores AS store
  ON store.id = product.store_id
WHERE store_order.order_status = 'delivered'
  AND product.status = 'published'
  AND store.status = 'active'
  AND item.product_id IS NOT NULL
GROUP BY item.product_id;

ALTER VIEW public.public_product_sales OWNER TO postgres;
REVOKE ALL ON public.public_product_sales FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_product_sales TO anon, authenticated;

COMMENT ON VIEW public.public_product_sales IS
  'Public aggregate only: product_id and delivered quantity for published products of active stores. Owner rights bypass source RLS solely to compute this filtered aggregation; source table grants are unchanged.';

NOTIFY pgrst, 'reload schema';
