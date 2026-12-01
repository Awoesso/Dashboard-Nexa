-- But: valider les FK existantes et sécuriser les montants/statuts.
-- Risque: des données locales invalides peuvent empêcher validation ou ajout de checks.
-- Impact frontend: les statuts/montants hors contrats deviennent refusés.

CREATE INDEX IF NOT EXISTS ai_usage_user_id_idx ON public.ai_usage(user_id);
CREATE INDEX IF NOT EXISTS store_template_assignments_template_id_idx ON public.store_template_assignments(template_id);
CREATE INDEX IF NOT EXISTS subscription_events_store_id_idx ON public.subscription_events(store_id);
CREATE INDEX IF NOT EXISTS subscription_events_subscription_id_idx ON public.subscription_events(subscription_id);
CREATE INDEX IF NOT EXISTS subscriptions_plan_id_idx ON public.subscriptions(plan_id);
DROP INDEX IF EXISTS public.profiles_id_unique_idx;

ALTER TABLE public.notifications VALIDATE CONSTRAINT notifications_recipient_id_fkey;
ALTER TABLE public.order_items VALIDATE CONSTRAINT order_items_store_id_fkey;
ALTER TABLE public.orders VALIDATE CONSTRAINT orders_customer_user_id_fkey;
ALTER TABLE public.products VALIDATE CONSTRAINT products_store_id_fkey;

DO $$
DECLARE
  constraint_sql text;
BEGIN
  FOREACH constraint_sql IN ARRAY ARRAY[
    'ALTER TABLE public.products ADD CONSTRAINT products_price_nonnegative CHECK (price>=0) NOT VALID',
    'ALTER TABLE public.products ADD CONSTRAINT products_compare_price_nonnegative CHECK (compare_price IS NULL OR compare_price>=0) NOT VALID',
    'ALTER TABLE public.orders ADD CONSTRAINT orders_total_amount_nonnegative CHECK (total_amount>=0) NOT VALID',
    'ALTER TABLE public.order_items ADD CONSTRAINT order_items_unit_price_nonnegative CHECK (unit_price>=0) NOT VALID',
    'ALTER TABLE public.product_files ADD CONSTRAINT product_files_size_nonnegative CHECK (file_size IS NULL OR file_size>=0) NOT VALID',
    'ALTER TABLE public.orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN (''pending'',''paid'',''failed'',''refunded'')) NOT VALID',
    'ALTER TABLE public.orders ADD CONSTRAINT orders_order_status_check CHECK (order_status IN (''pending'',''confirmed'',''processing'',''shipped'',''delivered'',''cancelled'',''returned'')) NOT VALID',
    'ALTER TABLE public.store_orders ADD CONSTRAINT store_orders_status_check CHECK (order_status IN (''pending'',''confirmed'',''processing'',''shipped'',''delivered'',''cancelled'',''returned'')) NOT VALID',
    'ALTER TABLE public.stores ADD CONSTRAINT stores_status_check CHECK (status IN (''active'',''inactive'',''pending'')) NOT VALID'
  ]
  LOOP
    BEGIN
      EXECUTE constraint_sql;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END $$;

ALTER TABLE public.products VALIDATE CONSTRAINT products_price_nonnegative;
ALTER TABLE public.products VALIDATE CONSTRAINT products_compare_price_nonnegative;
ALTER TABLE public.orders VALIDATE CONSTRAINT orders_total_amount_nonnegative;
ALTER TABLE public.order_items VALIDATE CONSTRAINT order_items_unit_price_nonnegative;
ALTER TABLE public.product_files VALIDATE CONSTRAINT product_files_size_nonnegative;
ALTER TABLE public.orders VALIDATE CONSTRAINT orders_payment_status_check;
ALTER TABLE public.orders VALIDATE CONSTRAINT orders_order_status_check;
ALTER TABLE public.store_orders VALIDATE CONSTRAINT store_orders_status_check;
ALTER TABLE public.stores VALIDATE CONSTRAINT stores_status_check;
