CREATE OR REPLACE FUNCTION public.create_order_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  recipient_user_id uuid;
BEGIN
  SELECT store.owner_id
  INTO recipient_user_id
  FROM public.stores AS store
  WHERE store.id = NEW.store_id
    AND store.owner_id IS NOT NULL;

  IF recipient_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      title,
      message,
      type,
      is_read,
      metadata,
      recipient_id,
      dedupe_key
    )
    VALUES (
      'Nouvelle commande',
      'Une nouvelle commande a été reçue.',
      'order',
      false,
      pg_catalog.jsonb_build_object(
        'order_id', NEW.order_id,
        'store_order_id', NEW.id,
        'store_id', NEW.store_id
      ),
      recipient_user_id,
      'store_order_created:' || NEW.id::text
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.create_order_notification() OWNER TO postgres;

CREATE OR REPLACE FUNCTION public.create_order_status_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_order_id uuid;
  target_store_order_id uuid;
  target_store_id uuid;
  recipient_user_id uuid;
  v_store_order record;
  event_key text;
BEGIN
  IF OLD.order_status IS NOT DISTINCT FROM NEW.order_status THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'store_orders' THEN
    target_order_id := NEW.order_id;
    target_store_order_id := NEW.id;
    target_store_id := NEW.store_id;

    SELECT store.owner_id
    INTO recipient_user_id
    FROM public.stores AS store
    WHERE store.id = target_store_id
      AND store.owner_id IS NOT NULL;

    IF recipient_user_id IS NOT NULL THEN
      event_key := 'store_order_status:' || target_store_order_id::text
        || ':' || NEW.order_status
        || ':' || pg_catalog.txid_current()::text;

      INSERT INTO public.notifications (
        title,
        message,
        type,
        is_read,
        metadata,
        recipient_id,
        dedupe_key
      )
      VALUES (
        'Commande mise à jour',
        'Le statut d’une commande a été mis à jour.',
        'order_status',
        false,
        pg_catalog.jsonb_build_object(
          'order_id', target_order_id,
          'store_order_id', target_store_order_id,
          'store_id', target_store_id,
          'old_status', OLD.order_status,
          'new_status', NEW.order_status
        ),
        recipient_user_id,
        event_key
      )
      ON CONFLICT DO NOTHING;
    END IF;
  ELSE
    FOR v_store_order IN
      SELECT
        child.id AS store_order_id,
        child.store_id,
        store.owner_id
      FROM public.store_orders AS child
      JOIN public.stores AS store ON store.id = child.store_id
      WHERE child.order_id = NEW.id
        AND store.owner_id IS NOT NULL
    LOOP
      event_key := 'store_order_status:' || v_store_order.store_order_id::text
        || ':' || NEW.order_status
        || ':' || pg_catalog.txid_current()::text;

      INSERT INTO public.notifications (
        title,
        message,
        type,
        is_read,
        metadata,
        recipient_id,
        dedupe_key
      )
      VALUES (
        'Commande mise à jour',
        'Le statut d’une commande a été mis à jour.',
        'order_status',
        false,
        pg_catalog.jsonb_build_object(
          'order_id', NEW.id,
          'store_order_id', v_store_order.store_order_id,
          'store_id', v_store_order.store_id,
          'old_status', OLD.order_status,
          'new_status', NEW.order_status
        ),
        v_store_order.owner_id,
        event_key
      )
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.create_order_status_notification() OWNER TO postgres;

CREATE OR REPLACE FUNCTION public.create_payment_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_store_order record;
  event_key text;
BEGIN
  IF OLD.payment_status IS NOT DISTINCT FROM NEW.payment_status THEN
    RETURN NEW;
  END IF;

  FOR v_store_order IN
    SELECT
      child.id AS store_order_id,
      child.store_id,
      store.owner_id
    FROM public.store_orders AS child
    JOIN public.stores AS store ON store.id = child.store_id
    WHERE child.order_id = NEW.id
      AND store.owner_id IS NOT NULL
  LOOP
    event_key := 'payment_status:' || v_store_order.store_order_id::text
      || ':' || NEW.payment_status
      || ':' || pg_catalog.txid_current()::text;

    INSERT INTO public.notifications (
      title,
      message,
      type,
      is_read,
      metadata,
      recipient_id,
      dedupe_key
    )
    VALUES (
      'Paiement mis à jour',
      'Le statut du paiement d’une commande a été mis à jour.',
      'payment',
      false,
      pg_catalog.jsonb_build_object(
        'order_id', NEW.id,
        'store_order_id', v_store_order.store_order_id,
        'store_id', v_store_order.store_id,
        'old_status', OLD.payment_status,
        'new_status', NEW.payment_status
      ),
      v_store_order.owner_id,
      event_key
    )
    ON CONFLICT DO NOTHING;
  END LOOP;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.create_payment_notification() OWNER TO postgres;

DO $$
DECLARE
  v_trigger record;
BEGIN
  FOR v_trigger IN
    SELECT namespace.nspname, relation.relname, existing_trigger.tgname
    FROM pg_catalog.pg_trigger AS existing_trigger
    JOIN pg_catalog.pg_class AS relation ON relation.oid = existing_trigger.tgrelid
    JOIN pg_catalog.pg_namespace AS namespace ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = 'public'
      AND relation.relname IN ('orders', 'store_orders', 'order_items')
      AND NOT existing_trigger.tgisinternal
      AND existing_trigger.tgfoid IN (
        'public.create_order_notification()'::regprocedure,
        'public.create_order_status_notification()'::regprocedure,
        'public.create_payment_notification()'::regprocedure
      )
  LOOP
    EXECUTE pg_catalog.format(
      'DROP TRIGGER %I ON %I.%I',
      v_trigger.tgname,
      v_trigger.nspname,
      v_trigger.relname
    );
  END LOOP;
END;
$$;

CREATE TRIGGER store_order_created_notification
AFTER INSERT ON public.store_orders
FOR EACH ROW
EXECUTE FUNCTION public.create_order_notification();

CREATE TRIGGER store_order_status_notification
AFTER UPDATE OF order_status ON public.store_orders
FOR EACH ROW
EXECUTE FUNCTION public.create_order_status_notification();
CREATE TRIGGER order_status_notification
AFTER UPDATE OF order_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.create_order_status_notification();

CREATE TRIGGER payment_status_notification
AFTER UPDATE OF payment_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.create_payment_notification();

REVOKE ALL ON FUNCTION public.create_order_notification()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_order_status_notification()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_payment_notification()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_notification() TO service_role;
GRANT EXECUTE ON FUNCTION public.create_order_status_notification() TO service_role;
GRANT EXECUTE ON FUNCTION public.create_payment_notification() TO service_role;
