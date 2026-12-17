-- But: rendre le checkout public idempotent et limiter les abus.
-- Risque: une valeur d'idempotence invalide est rejetée par le typage uuid;
--      un client qui dépasse 5 créations par minute reçoit une erreur 53400.
-- Impact: la signature gagne un paramètre optionnel en fin de liste, donc les
--      appels à 6 arguments restent valides. Aucune lecture n'est modifiée.

-- 1. Clé d'idempotence sur les commandes -------------------------------------

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key uuid;

COMMENT ON COLUMN public.orders.idempotency_key IS
  'Clé fournie par le client pour rendre le checkout rejouable sans doublon.';

-- Index partiel: les commandes historiques (clé NULL) ne sont pas concernées.
CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency_key_key
  ON public.orders (idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 2. Table de rate limiting --------------------------------------------------

CREATE TABLE IF NOT EXISTS public.checkout_rate_limit (
  ip_hash text NOT NULL,
  window_start timestamp with time zone NOT NULL,
  count integer NOT NULL DEFAULT 0,
  CONSTRAINT checkout_rate_limit_pkey PRIMARY KEY (ip_hash, window_start),
  CONSTRAINT checkout_rate_limit_count_check CHECK (count >= 0)
);

ALTER TABLE public.checkout_rate_limit ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.checkout_rate_limit IS
  'Compteur glissant des tentatives de checkout, par identité hachée et par fenêtre. '
  'Aucun accès direct client: seule la fonction SECURITY DEFINER y touche.';

-- Aucune policy: la table n'est lisible que par son propriétaire (postgres).
REVOKE ALL ON TABLE public.checkout_rate_limit FROM PUBLIC, anon, authenticated, service_role;

-- 3. Compteur SECURITY DEFINER ----------------------------------------------

CREATE OR REPLACE FUNCTION public.check_checkout_rate_limit(
  p_limit integer DEFAULT 5,
  p_window interval DEFAULT interval '1 minute'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_headers jsonb;
  v_forwarded text;
  v_identity text;
  v_ip_hash text;
  v_window_seconds double precision;
  v_window_start timestamp with time zone;
  v_count integer;
BEGIN
  -- En-têtes PostgREST (absents en psql: on retombe sur auth.uid() puis 'unknown').
  BEGIN
    v_headers := nullif(current_setting('request.headers', true), '')::jsonb;
  EXCEPTION
    WHEN invalid_text_representation THEN
      v_headers := NULL;
  END;

  v_forwarded := split_part(
    coalesce(
      v_headers ->> 'x-forwarded-for',
      v_headers ->> 'cf-connecting-ip',
      ''
    ),
    ',',
    1
  );

  v_identity := coalesce(
    nullif(btrim(v_forwarded), ''),
    auth.uid()::text,
    'unknown'
  );

  -- On ne stocke jamais l'IP en clair.
  v_ip_hash := pg_catalog.md5(v_identity);

  v_window_seconds := greatest(extract(epoch FROM p_window), 1);
  v_window_start := to_timestamp(
    floor(extract(epoch FROM now()) / v_window_seconds) * v_window_seconds
  );

  INSERT INTO public.checkout_rate_limit AS limit_row (ip_hash, window_start, count)
  VALUES (v_ip_hash, v_window_start, 1)
  ON CONFLICT (ip_hash, window_start)
  DO UPDATE SET count = limit_row.count + 1
  RETURNING count INTO v_count;

  -- Purge opportuniste des fenêtres expirées, y compris les identités inactives.
  IF v_count = 1 AND pg_catalog.random() < 0.01 THEN
    DELETE FROM public.checkout_rate_limit
    WHERE window_start < now() - interval '1 day';
  END IF;

  IF v_count > p_limit THEN
    RAISE EXCEPTION
      'Trop de tentatives de commande. Réessayez dans une minute.'
      USING ERRCODE = '53400';
  END IF;
END;
$$;

ALTER FUNCTION public.check_checkout_rate_limit(integer, interval) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.check_checkout_rate_limit(integer, interval) FROM PUBLIC, anon, authenticated, service_role;

-- 4. RPC de checkout idempotente --------------------------------------------

DROP FUNCTION IF EXISTS public.create_multivendor_order(text, text, text, jsonb, text, text);

CREATE OR REPLACE FUNCTION public.create_multivendor_order(
  p_customer_name text,
  p_customer_phone text,
  p_shipping_address text,
  p_items jsonb,
  p_city text DEFAULT 'Lomé',
  p_notes text DEFAULT NULL,
  p_idempotency_key uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_existing_order_id uuid;
  v_order_id uuid := gen_random_uuid();
  v_order_number text;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_product_name text;
  v_price numeric(12,2);
  v_store_id uuid;
  v_product_status text;
  v_total numeric(12,2) := 0;
BEGIN
  -- Rejeu rapide: la même clé renvoie la commande déjà créée.
  IF p_idempotency_key IS NOT NULL THEN
    SELECT o.id INTO v_existing_order_id
    FROM public.orders AS o
    WHERE o.idempotency_key = p_idempotency_key;

    IF v_existing_order_id IS NOT NULL THEN
      RETURN v_existing_order_id;
    END IF;

    -- Sérialise deux appels concurrents portant la même clé.
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(p_idempotency_key::text, 0)
    );

    SELECT o.id INTO v_existing_order_id
    FROM public.orders AS o
    WHERE o.idempotency_key = p_idempotency_key;

    IF v_existing_order_id IS NOT NULL THEN
      RETURN v_existing_order_id;
    END IF;
  END IF;

  -- Limite d'abus: 5 créations par minute et par IP (ou par utilisateur).
  PERFORM public.check_checkout_rate_limit(5, interval '1 minute');

  IF nullif(trim(p_customer_name), '') IS NULL THEN
    RAISE EXCEPTION 'Le nom du client est obligatoire';
  END IF;

  IF nullif(trim(p_customer_phone), '') IS NULL THEN
    RAISE EXCEPTION 'Le téléphone du client est obligatoire';
  END IF;

  IF nullif(trim(p_shipping_address), '') IS NULL THEN
    RAISE EXCEPTION 'L’adresse de livraison est obligatoire';
  END IF;

  IF p_items IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Le panier est vide ou invalide';
  END IF;

  v_order_number :=
    'DSK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  INSERT INTO public.orders (
    id, order_number, customer_name, customer_phone,
    shipping_address, city, notes, total_amount, currency,
    payment_method, payment_status, order_status, customer_user_id,
    idempotency_key
  )
  VALUES (
    v_order_id, v_order_number, trim(p_customer_name),
    trim(p_customer_phone), trim(p_shipping_address),
    coalesce(nullif(trim(p_city), ''), 'Lomé'), p_notes,
    0, 'XOF', 'cash_on_delivery', 'pending', 'pending', auth.uid(),
    p_idempotency_key
  );

  FOR v_item IN
    SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    IF nullif(v_item->>'product_id', '') IS NULL
       OR nullif(v_item->>'quantity', '') IS NULL THEN
      RAISE EXCEPTION 'Article du panier incomplet';
    END IF;

    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;

    IF v_quantity < 1 OR v_quantity > 100 THEN
      RAISE EXCEPTION 'Quantité invalide';
    END IF;

    SELECT p.name, p.price, p.store_id, p.status
    INTO v_product_name, v_price, v_store_id, v_product_status
    FROM public.products AS p
    WHERE p.id = v_product_id
    FOR SHARE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produit introuvable : %', v_product_id;
    END IF;

    IF v_product_status IS DISTINCT FROM 'published' THEN
      RAISE EXCEPTION 'Ce produit n’est pas disponible à la vente';
    END IF;

    IF v_store_id IS NULL THEN
      RAISE EXCEPTION
        'Le produit % doit être affecté à une boutique avant la vente',
        v_product_name;
    END IF;

    IF v_price IS NULL OR v_price < 0 THEN
      RAISE EXCEPTION 'Prix invalide pour le produit %', v_product_name;
    END IF;

    IF NOT EXISTS (
      SELECT 1
      FROM public.stores AS s
      WHERE s.id = v_store_id
        AND s.status = 'active'
    ) THEN
      RAISE EXCEPTION
        'La boutique du produit % est indisponible',
        v_product_name;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, product_name, unit_price,
      quantity, selected_variant, store_id
    )
    VALUES (
      v_order_id, v_product_id, v_product_name, v_price,
      v_quantity, nullif(v_item->>'selected_variant', ''), v_store_id
    );

    v_total := v_total + (v_price * v_quantity);
  END LOOP;

  INSERT INTO public.store_orders (
    order_id, store_id, subtotal, currency, order_status
  )
  SELECT
    oi.order_id,
    oi.store_id,
    sum(oi.unit_price * oi.quantity),
    'XOF',
    'pending'
  FROM public.order_items AS oi
  WHERE oi.order_id = v_order_id
  GROUP BY oi.order_id, oi.store_id;

  UPDATE public.orders
  SET total_amount = v_total
  WHERE id = v_order_id;

  RETURN v_order_id;
END;
$$;

ALTER FUNCTION public.create_multivendor_order(text, text, text, jsonb, text, text, uuid) OWNER TO postgres;

-- Privilèges: révoqués puis réaccordés explicitement, comme le reste du schéma.
REVOKE ALL ON FUNCTION public.create_multivendor_order(text, text, text, jsonb, text, text, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_multivendor_order(text, text, text, jsonb, text, text, uuid)
  TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
