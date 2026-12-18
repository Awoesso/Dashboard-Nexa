-- But: fermer les écritures client trop larges sur store_orders et notifications,
--      protéger les compteurs produits et appliquer le stock au checkout.
-- Risque: un client qui écrivait une colonne désormais révoquée reçoit une erreur
--      de privilège. Le frontend n'écrit que order_status et is_read (vérifié).
-- Impact: aucune lecture modifiée; les suppressions de notifications deviennent
--      possibles (aucune policy DELETE n'existait), le stock suivi est décrémenté.

-- 1. store_orders : le vendeur ne peut changer que le statut -----------------

REVOKE UPDATE ON TABLE public.store_orders FROM anon, authenticated;
GRANT UPDATE (order_status) ON TABLE public.store_orders TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_store_order_immutable_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.order_id IS DISTINCT FROM OLD.order_id
     OR NEW.store_id IS DISTINCT FROM OLD.store_id
     OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
     OR NEW.currency IS DISTINCT FROM OLD.currency
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'store_orders: seuls order_status peut être modifié'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_store_order_immutable_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_store_order_immutable_fields ON public.store_orders;
CREATE TRIGGER guard_store_order_immutable_fields
BEFORE UPDATE ON public.store_orders
FOR EACH ROW
EXECUTE FUNCTION public.guard_store_order_immutable_fields();

-- 2. notifications : seul is_read est modifiable, et la suppression est permise

REVOKE UPDATE ON TABLE public.notifications FROM anon, authenticated;
GRANT UPDATE (is_read) ON TABLE public.notifications TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_notification_immutable_content()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.recipient_id IS DISTINCT FROM OLD.recipient_id
     OR NEW.title IS DISTINCT FROM OLD.title
     OR NEW.message IS DISTINCT FROM OLD.message
     OR NEW.type IS DISTINCT FROM OLD.type
     OR NEW.metadata IS DISTINCT FROM OLD.metadata
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'notifications: seul is_read peut être modifié'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_notification_immutable_content() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_notification_immutable_content ON public.notifications;
CREATE TRIGGER guard_notification_immutable_content
BEFORE UPDATE ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.guard_notification_immutable_content();

-- Suppression limitée aux notifications dont le destinataire est l'utilisateur courant.
DROP POLICY IF EXISTS "notifications_recipient_delete" ON public.notifications;
CREATE POLICY "notifications_recipient_delete"
ON public.notifications
FOR DELETE
TO authenticated
USING (recipient_id = (SELECT auth.uid()));

-- 3. products : les compteurs restent pilotés par le serveur -----------------

CREATE OR REPLACE FUNCTION public.guard_product_counters()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND (NEW.sales_count IS DISTINCT FROM OLD.sales_count
          OR NEW.view_count IS DISTINCT FROM OLD.view_count) THEN
    RAISE EXCEPTION 'products: sales_count et view_count ne sont pas modifiables par le client'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_product_counters() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS guard_product_counters ON public.products;
CREATE TRIGGER guard_product_counters
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.guard_product_counters();

-- 4. product_images : la limite de 4 s'applique aussi au déplacement d'une image

CREATE OR REPLACE FUNCTION public.enforce_product_images_limit_on_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  image_count integer;
BEGIN
  IF NEW.product_id IS NOT DISTINCT FROM OLD.product_id THEN
    RETURN NEW;
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(NEW.product_id::text, 0)
  );

  SELECT count(*) INTO image_count
  FROM public.product_images
  WHERE product_id = NEW.product_id
    AND id <> NEW.id;

  IF image_count >= 4 THEN
    RAISE EXCEPTION 'product_images: 4 images maximum par produit'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_product_images_limit_on_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS enforce_product_images_limit_on_update ON public.product_images;
CREATE TRIGGER enforce_product_images_limit_on_update
BEFORE UPDATE OF product_id ON public.product_images
FOR EACH ROW
EXECUTE FUNCTION public.enforce_product_images_limit_on_update();

-- 5. stock : décrément atomique à l'insertion d'une ligne de commande --------

CREATE OR REPLACE FUNCTION public.apply_order_item_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  affected integer;
BEGIN
  IF NEW.quantity IS NULL OR NEW.quantity <= 0 THEN
    RAISE EXCEPTION 'order_items: quantité invalide' USING ERRCODE = '23514';
  END IF;

  UPDATE public.products
  SET stock_quantity = stock_quantity - NEW.quantity
  WHERE id = NEW.product_id
    AND track_inventory = true
    AND stock_quantity >= NEW.quantity;

  GET DIAGNOSTICS affected = ROW_COUNT;

  IF affected = 0 THEN
    -- Soit le produit ne suit pas le stock (rien à faire), soit il est insuffisant.
    IF EXISTS (
      SELECT 1 FROM public.products
      WHERE id = NEW.product_id AND track_inventory = true
    ) THEN
      RAISE EXCEPTION 'stock insuffisant pour le produit %', NEW.product_id
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_order_item_stock() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS apply_order_item_stock ON public.order_items;
CREATE TRIGGER apply_order_item_stock
AFTER INSERT ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.apply_order_item_stock();

NOTIFY pgrst, 'reload schema';
