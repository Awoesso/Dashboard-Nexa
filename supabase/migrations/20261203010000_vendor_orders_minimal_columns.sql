-- But: limiter vendor_orders aux colonnes consommées par le frontend et store_id.
-- Risque: un consommateur non recensé peut dépendre d'une colonne retirée.
-- Impact: les marchands gardent leur sous-total, leurs statuts et les coordonnées de livraison.

DROP VIEW IF EXISTS public.vendor_orders;

CREATE VIEW public.vendor_orders
WITH (security_invoker = true)
AS
SELECT
  so.id AS store_order_id,
  so.order_id,
  so.store_id,
  so.order_status,
  so.subtotal AS store_total,
  so.currency AS store_currency,
  so.created_at AS store_order_created_at,
  o.order_number,
  o.customer_name,
  o.customer_phone,
  o.shipping_address,
  o.city,
  o.notes,
  o.payment_method,
  o.payment_status
FROM public.store_orders so
JOIN public.orders o ON o.id=so.order_id;

REVOKE ALL ON TABLE public.vendor_orders FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.vendor_orders TO authenticated;
GRANT ALL ON TABLE public.vendor_orders TO service_role;
