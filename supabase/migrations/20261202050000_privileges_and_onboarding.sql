-- But: limiter les privilèges clients et conserver un seul onboarding Auth.
-- Risque: retirer un GRANT applicatif peut rompre une fonctionnalité non visible.
-- Impact frontend: publication public et CRUD propriétaire restent conformes aux policies.

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY[
    'ai_usage','notifications','order_items','orders','plans','product_files',
    'product_images','products','profiles','push_subscriptions','store_orders',
    'store_settings','store_template_assignments','store_templates','stores',
    'subscription_events','subscriptions'
  ]
  LOOP
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', r);
  END LOOP;
END $$;

GRANT SELECT ON public.products, public.stores, public.product_images,
  public.store_templates, public.plans TO anon;

GRANT SELECT ON public.stores, public.store_settings, public.products,
  public.product_images, public.product_files, public.store_templates,
  public.plans, public.profiles, public.store_orders, public.order_items,
  public.orders, public.notifications, public.push_subscriptions,
  public.subscriptions, public.subscription_events, public.ai_usage
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON public.stores, public.store_settings,
  public.products, public.product_images, public.product_files, public.profiles,
  public.store_orders, public.order_items, public.orders, public.notifications,
  public.push_subscriptions, public.store_template_assignments
TO authenticated;
