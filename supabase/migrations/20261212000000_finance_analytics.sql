-- But: alimenter la page /dashboard/finance avec des agrégats calculés en base.
-- Risque: nouvelles fonctions SECURITY DEFINER et tables privées de coûts et de vues.
-- Impact: RLS cloisonne les données privées; une seule RPC par chargement
--         fournit les agrégats et épargne la connexion mobile.
-- Question ouverte: un paiement remboursé ou échoué après livraison doit-il
--                    rester compté comme encaissé? La règle actuelle est conservée.
-- La marge utilise le coût d'achat actuel, pas un coût historique au moment de la vente.

-- 1. Coûts d'achat privés -----------------------------------------------------

CREATE TABLE IF NOT EXISTS public.product_costs (
  product_id uuid PRIMARY KEY
    REFERENCES public.products (id) ON DELETE CASCADE,
  store_id uuid NOT NULL
    REFERENCES public.stores (id) ON DELETE CASCADE,
  cost_price numeric(12, 2),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT product_costs_cost_price_nonnegative
    CHECK (cost_price IS NULL OR cost_price >= 0)
);

ALTER TABLE public.product_costs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS product_costs_owner_select ON public.product_costs;
CREATE POLICY product_costs_owner_select
  ON public.product_costs
  FOR SELECT TO authenticated
  USING (public.owns_store(store_id));

DROP POLICY IF EXISTS product_costs_owner_insert ON public.product_costs;
CREATE POLICY product_costs_owner_insert
  ON public.product_costs
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_store(store_id));

DROP POLICY IF EXISTS product_costs_owner_update ON public.product_costs;
CREATE POLICY product_costs_owner_update
  ON public.product_costs
  FOR UPDATE TO authenticated
  USING (public.owns_store(store_id))
  WITH CHECK (public.owns_store(store_id));

DROP POLICY IF EXISTS product_costs_owner_delete ON public.product_costs;
CREATE POLICY product_costs_owner_delete
  ON public.product_costs
  FOR DELETE TO authenticated
  USING (public.owns_store(store_id));

DROP POLICY IF EXISTS product_costs_mfa_assurance_guard ON public.product_costs;
CREATE POLICY product_costs_mfa_assurance_guard
  ON public.product_costs
  AS RESTRICTIVE
  FOR ALL TO authenticated
  USING (public.authenticated_mfa_requirement_met())
  WITH CHECK (public.authenticated_mfa_requirement_met());

REVOKE ALL ON TABLE public.product_costs FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public.product_costs TO authenticated;

COMMENT ON TABLE public.product_costs IS
  'Coût d''achat actuel privé par produit; les marges historiques utilisent ce coût courant.';

CREATE INDEX IF NOT EXISTS product_costs_store_id_idx
  ON public.product_costs (store_id);

-- 2. Compteur horaire de vues produit ----------------------------------------
-- Plafond: au plus 200 vues par produit et par heure afin de limiter les abus.
-- Aucun identifiant visiteur, adresse IP ni en-tête n'est conservé.

CREATE TABLE IF NOT EXISTS public.store_product_views (
  store_id uuid NOT NULL REFERENCES public.stores (id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  hour timestamp with time zone NOT NULL DEFAULT date_trunc('hour', now()),
  views integer NOT NULL DEFAULT 0,
  CONSTRAINT store_product_views_pkey PRIMARY KEY (store_id, product_id, hour),
  CONSTRAINT store_product_views_count_check CHECK (views BETWEEN 0 AND 200)
);

ALTER TABLE public.store_product_views ENABLE ROW LEVEL SECURITY;

-- Aucune policy: la table n'est écrite que par la fonction ci-dessous.
REVOKE ALL ON TABLE public.store_product_views FROM PUBLIC, anon, authenticated, service_role;

CREATE INDEX IF NOT EXISTS store_product_views_store_hour_idx
  ON public.store_product_views (store_id, hour DESC);

COMMENT ON TABLE public.store_product_views IS
  'Compteur horaire de vues par produit, plafonné à 200. Aucune donnée visiteur ou réseau.';

-- 3. Index de lecture pour les agrégats ---------------------------------------

CREATE INDEX IF NOT EXISTS store_orders_store_created_idx
  ON public.store_orders (store_id, created_at DESC);

CREATE INDEX IF NOT EXISTS order_items_store_order_idx
  ON public.order_items (store_id, order_id);

CREATE INDEX IF NOT EXISTS order_items_product_store_idx
  ON public.order_items (product_id, store_id);

CREATE INDEX IF NOT EXISTS products_store_published_idx
  ON public.products (store_id, stock_quantity)
  WHERE status = 'published';

-- 4. Définition commune de l'encaissement -------------------------------------
-- Encaissé = paiement marqué payé, ou commande livrée (cash à la livraison),
-- et jamais une commande annulée ou retournée.

CREATE OR REPLACE FUNCTION public.finance_is_collected(
  p_order_status text,
  p_payment_status text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT coalesce(p_order_status, '') NOT IN ('cancelled', 'returned')
     AND (p_order_status = 'delivered' OR p_payment_status = 'paid');
$$;

REVOKE ALL ON FUNCTION public.finance_is_collected(text, text)
  FROM PUBLIC, anon, authenticated, service_role;

-- 5. Saisie du coût d'achat ---------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_product_cost_price(
  p_product_id uuid,
  p_cost_price numeric
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_store_id uuid;
  v_cost numeric(12, 2);
BEGIN
  IF NOT public.authenticated_mfa_requirement_met() THEN
    RAISE EXCEPTION 'Authentification multifacteur requise' USING ERRCODE = '42501';
  END IF;

  SELECT p.store_id INTO v_store_id
  FROM public.products p
  WHERE p.id = p_product_id;

  IF v_store_id IS NULL OR NOT public.owns_store(v_store_id) THEN
    RAISE EXCEPTION 'Accès refusé à ce produit' USING ERRCODE = '42501';
  END IF;

  IF p_cost_price IS NOT NULL AND (p_cost_price < 0 OR p_cost_price > 9999999999.99) THEN
    RAISE EXCEPTION 'Coût d''achat invalide' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.product_costs (product_id, store_id, cost_price, updated_at)
  VALUES (p_product_id, v_store_id, p_cost_price, now())
  ON CONFLICT (product_id) DO UPDATE
  SET store_id = EXCLUDED.store_id,
      cost_price = EXCLUDED.cost_price,
      updated_at = EXCLUDED.updated_at
  RETURNING cost_price INTO v_cost;

  RETURN v_cost;
END;
$$;

REVOKE ALL ON FUNCTION public.set_product_cost_price(uuid, numeric)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.set_product_cost_price(uuid, numeric)
  TO authenticated;

-- 6. Enregistrement d'une visite produit --------------------------------------

CREATE OR REPLACE FUNCTION public.record_product_view(p_product_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_store_id uuid;
  v_hour timestamp with time zone := date_trunc('hour', now());
BEGIN
  SELECT p.store_id INTO v_store_id
  FROM public.products p
  JOIN public.stores s ON s.id = p.store_id
  WHERE p.id = p_product_id
    AND p.status = 'published'
    AND s.status = 'active';

  IF v_store_id IS NULL THEN
    RETURN;
  END IF;

  INSERT INTO public.store_product_views AS existing (store_id, product_id, hour, views)
  VALUES (v_store_id, p_product_id, v_hour, 1)
  ON CONFLICT (store_id, product_id, hour) DO UPDATE
  SET views = LEAST(existing.views + 1, 200);

  IF pg_catalog.random() < 0.01 THEN
    DELETE FROM public.store_product_views
    WHERE hour < now() - interval '120 days';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.record_product_view(uuid)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.record_product_view(uuid)
  TO anon, authenticated;

-- 7. Vue financière complète --------------------------------------------------
-- Un seul appel réseau, sept sections bornées (max 30 lignes chacune).

CREATE OR REPLACE FUNCTION public.finance_overview(
  p_store_id uuid,
  p_days integer DEFAULT 30
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_days integer := least(greatest(coalesce(p_days, 30), 7), 90);
  v_now timestamp with time zone := now();
  v_month_start timestamp with time zone := date_trunc('month', now());
  v_prev_start timestamp with time zone := date_trunc('month', now()) - interval '1 month';
  v_period_start timestamp with time zone :=
    date_trunc('day', now()) - ((v_days - 1) || ' days')::interval;
  v_currency text := 'XOF';
  v_result jsonb;
BEGIN
  IF NOT public.authenticated_mfa_requirement_met() THEN
    RAISE EXCEPTION 'Authentification multifacteur requise' USING ERRCODE = '42501';
  END IF;

  IF NOT public.owns_store(p_store_id) THEN
    RAISE EXCEPTION 'Accès refusé aux finances de cette boutique' USING ERRCODE = '42501';
  END IF;

  SELECT coalesce(s.currency, 'XOF') INTO v_currency
  FROM public.stores s
  WHERE s.id = p_store_id;

  SELECT jsonb_build_object(

    'currency', v_currency,
    'generated_at', v_now,
    'period_days', v_days,

    /* --- KPI du mois en cours, comparés au mois précédent ----------------- */
    'kpis', (
      WITH scoped AS (
        SELECT so.subtotal,
               so.created_at,
               public.finance_is_collected(so.order_status, o.payment_status) AS collected,
               so.order_status IN ('cancelled', 'returned') AS cancelled
        FROM public.store_orders so
        JOIN public.orders o ON o.id = so.order_id
        WHERE so.store_id = p_store_id
          AND so.created_at >= v_prev_start
          AND so.created_at < v_now + interval '1 day'
      ),
      agg AS (
        SELECT
          coalesce(sum(subtotal) FILTER (
            WHERE collected AND created_at >= v_month_start
          ), 0) AS revenue_month,
          coalesce(sum(subtotal) FILTER (
            WHERE collected AND created_at >= v_prev_start AND created_at < v_month_start
          ), 0) AS revenue_prev,
          count(*) FILTER (
            WHERE collected AND created_at >= v_month_start
          ) AS paid_month,
          count(*) FILTER (
            WHERE collected AND created_at >= v_prev_start AND created_at < v_month_start
          ) AS paid_prev,
          count(*) FILTER (
            WHERE cancelled AND created_at >= v_month_start
          ) AS cancelled_month,
          coalesce(sum(subtotal) FILTER (
            WHERE created_at >= v_month_start
          ), 0) AS displayed_month,
          coalesce(sum(subtotal) FILTER (
            WHERE cancelled AND created_at >= v_month_start
          ), 0) AS cancelled_amount_month,
          count(*) FILTER (WHERE created_at >= v_month_start) AS created_month
        FROM scoped
      ),
      views AS (
        SELECT coalesce(sum(hourly_view.views), 0) AS views_month
        FROM public.store_product_views AS hourly_view
        WHERE hourly_view.store_id = p_store_id
          AND hourly_view.hour >= v_month_start
      )
      SELECT jsonb_build_object(
        'revenue_month', a.revenue_month,
        'revenue_prev_month', a.revenue_prev,
        'revenue_change', CASE
          WHEN a.revenue_prev > 0
            THEN round((a.revenue_month - a.revenue_prev) / a.revenue_prev * 100, 1)
        END,
        'orders_paid_month', a.paid_month,
        'orders_paid_prev_month', a.paid_prev,
        'orders_cancelled_month', a.cancelled_month,
        'cancelled_amount_month', a.cancelled_amount_month,
        'displayed_month', a.displayed_month,
        'orders_created_month', a.created_month,
        'average_basket_month', CASE
          WHEN a.paid_month > 0 THEN round(a.revenue_month / a.paid_month, 0) ELSE 0
        END,
        'average_basket_prev_month', CASE
          WHEN a.paid_prev > 0 THEN round(a.revenue_prev / a.paid_prev, 0) ELSE 0
        END,
        'views_month', vs.views_month,
        'conversion_month', CASE
          WHEN vs.views_month > 0
            THEN round(a.created_month::numeric / vs.views_month * 100, 1)
        END,
        'spark', (
          WITH days AS (
            SELECT generate_series(
              date_trunc('day', v_now) - interval '29 days',
              date_trunc('day', v_now),
              interval '1 day'
            ) AS day
          ),
          revenue AS (
            SELECT date_trunc('day', so.created_at) AS day,
                   sum(so.subtotal) AS revenue,
                   count(*) AS orders
            FROM public.store_orders so
            JOIN public.orders o ON o.id = so.order_id
            WHERE so.store_id = p_store_id
              AND so.created_at >= date_trunc('day', v_now) - interval '29 days'
              AND public.finance_is_collected(so.order_status, o.payment_status)
            GROUP BY 1
          ),
          created AS (
            SELECT date_trunc('day', so.created_at) AS day, count(*) AS orders
            FROM public.store_orders so
            WHERE so.store_id = p_store_id
              AND so.created_at >= date_trunc('day', v_now) - interval '29 days'
            GROUP BY 1
          ),
          views AS (
            SELECT date_trunc('day', v.hour) AS day, sum(v.views) AS views
            FROM public.store_product_views AS v
            WHERE v.store_id = p_store_id
              AND v.hour >= date_trunc('day', v_now) - interval '29 days'
            GROUP BY 1
          )
          SELECT jsonb_build_object(
            'revenue', coalesce(jsonb_agg(round(coalesce(r.revenue, 0), 0) ORDER BY d.day), '[]'::jsonb),
            'orders', coalesce(jsonb_agg(coalesce(c.orders, 0) ORDER BY d.day), '[]'::jsonb),
            'basket', coalesce(jsonb_agg(CASE
              WHEN coalesce(r.orders, 0) > 0
                THEN round(coalesce(r.revenue, 0) / r.orders, 0)
              ELSE 0
            END ORDER BY d.day), '[]'::jsonb),
            'views', coalesce(jsonb_agg(coalesce(vw.views, 0) ORDER BY d.day), '[]'::jsonb),
            'conversion', coalesce(jsonb_agg(CASE
              WHEN coalesce(vw.views, 0) > 0
                THEN round(coalesce(c.orders, 0)::numeric / vw.views * 100, 1)
              ELSE 0
            END ORDER BY d.day), '[]'::jsonb)
          )
          FROM days d
          LEFT JOIN revenue r ON r.day = d.day
          LEFT JOIN created c ON c.day = d.day
          LEFT JOIN views vw ON vw.day = d.day
        )
      )
      FROM agg a
      CROSS JOIN views vs
    ),

    /* --- Série journalière sur la période demandée ------------------------ */
    'daily', (
      WITH days AS (
        SELECT generate_series(v_period_start, date_trunc('day', v_now), interval '1 day') AS day
      ),
      revenue AS (
        SELECT date_trunc('day', so.created_at) AS day,
               sum(so.subtotal) AS revenue,
               count(*) AS orders
        FROM public.store_orders so
        JOIN public.orders o ON o.id = so.order_id
        WHERE so.store_id = p_store_id
          AND so.created_at >= v_period_start
          AND public.finance_is_collected(so.order_status, o.payment_status)
        GROUP BY 1
      ),
      created AS (
        SELECT date_trunc('day', so.created_at) AS day, count(*) AS orders
        FROM public.store_orders so
        WHERE so.store_id = p_store_id
          AND so.created_at >= v_period_start
        GROUP BY 1
      )
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'date', to_char(d.day, 'YYYY-MM-DD'),
        'revenue', round(coalesce(r.revenue, 0), 0),
        'orders', coalesce(c.orders, 0)
      ) ORDER BY d.day), '[]'::jsonb)
      FROM days d
      LEFT JOIN revenue r ON r.day = d.day
      LEFT JOIN created c ON c.day = d.day
    ),

    /* --- Classements produits (30 derniers jours, encaissé) --------------- */
    'products', (
      WITH sold AS (
        SELECT p.id,
               p.name,
               costs.cost_price,
               p.stock_quantity,
               p.track_inventory,
               sum(oi.quantity)::integer AS quantity,
               sum(oi.unit_price * oi.quantity) AS revenue
        FROM public.order_items oi
        JOIN public.store_orders so
          ON so.order_id = oi.order_id AND so.store_id = oi.store_id
        JOIN public.orders o ON o.id = so.order_id
        JOIN public.products p ON p.id = oi.product_id
        LEFT JOIN public.product_costs AS costs
          ON costs.product_id = p.id AND costs.store_id = p.store_id
        WHERE so.store_id = p_store_id
          AND so.created_at >= v_now - interval '30 days'
          AND oi.product_id IS NOT NULL
          AND public.finance_is_collected(so.order_status, o.payment_status)
        GROUP BY p.id, p.name, costs.cost_price, p.stock_quantity, p.track_inventory
      )
      SELECT jsonb_build_object(
        'by_revenue', (
          SELECT coalesce(jsonb_agg(jsonb_build_object(
            'id', x.id,
            'name', x.name,
            'quantity', x.quantity,
            'revenue', round(x.revenue, 0),
            'stock', x.stock_quantity,
            'cost', x.cost_price
          ) ORDER BY x.revenue DESC), '[]'::jsonb)
          FROM (SELECT * FROM sold ORDER BY revenue DESC LIMIT 5) x
        ),
        'by_margin', (
          SELECT coalesce(jsonb_agg(jsonb_build_object(
            'id', x.id,
            'name', x.name,
            'quantity', x.quantity,
            'revenue', round(x.revenue, 0),
            'margin', round(x.margin, 0)
          ) ORDER BY x.margin DESC), '[]'::jsonb)
          FROM (
            SELECT id, name, quantity, revenue,
                   revenue - cost_price * quantity AS margin
            FROM sold
            WHERE cost_price IS NOT NULL
            ORDER BY revenue - cost_price * quantity DESC
            LIMIT 5
          ) x
        ),
        'missing_cost', (
          SELECT count(*) FROM sold WHERE cost_price IS NULL
        ),
        'missing_cost_products', (
          SELECT coalesce(jsonb_agg(jsonb_build_object(
            'id', z.id,
            'name', z.name,
            'revenue', round(z.revenue, 0)
          ) ORDER BY z.revenue DESC), '[]'::jsonb)
          FROM (SELECT * FROM sold WHERE cost_price IS NULL ORDER BY revenue DESC LIMIT 5) z
        ),
        'dead_stock', (
          SELECT coalesce(jsonb_agg(jsonb_build_object(
            'id', d.id,
            'name', d.name,
            'stock', d.stock_quantity
          ) ORDER BY d.stock_quantity DESC), '[]'::jsonb)
          FROM (
            SELECT p.id, p.name, p.stock_quantity
            FROM public.products p
            WHERE p.store_id = p_store_id
              AND p.status = 'published'
              AND p.track_inventory
              AND p.stock_quantity > 0
              AND NOT EXISTS (
                SELECT 1
                FROM public.order_items oi
                JOIN public.store_orders so
                  ON so.order_id = oi.order_id AND so.store_id = oi.store_id
                WHERE oi.product_id = p.id
                  AND so.store_id = p_store_id
                  AND so.created_at >= v_now - interval '30 days'
              )
            ORDER BY p.stock_quantity DESC
            LIMIT 5
          ) d
        ),
        'dead_stock_count', (
          SELECT count(*)
          FROM public.products p
          WHERE p.store_id = p_store_id
            AND p.status = 'published'
            AND p.track_inventory
            AND p.stock_quantity > 0
            AND NOT EXISTS (
              SELECT 1
              FROM public.order_items oi
              JOIN public.store_orders so
                ON so.order_id = oi.order_id AND so.store_id = oi.store_id
              WHERE oi.product_id = p.id
                AND so.store_id = p_store_id
                AND so.created_at >= v_now - interval '30 days'
            )
        )
      )
    ),

    /* --- Canaux de paiement : affiché, encaissé, annulé ------------------- */
    'channels', (
      WITH base AS (
        SELECT
          CASE
            WHEN o.payment_method IN ('flooz', 't_money', 'tmoney', 'mobile_money', 'mobile-money')
              THEN 'mobile_money'
            WHEN o.payment_method = 'cash_on_delivery'
              THEN 'cash_on_delivery'
            ELSE 'other'
          END AS bucket,
          o.payment_method AS method,
          so.subtotal,
          public.finance_is_collected(so.order_status, o.payment_status) AS collected,
          so.order_status IN ('cancelled', 'returned') AS cancelled
        FROM public.store_orders so
        JOIN public.orders o ON o.id = so.order_id
        WHERE so.store_id = p_store_id
          AND so.created_at >= v_now - interval '30 days'
      ),
      buckets AS (
        SELECT bucket,
               count(*) AS orders,
               coalesce(sum(subtotal), 0) AS displayed,
               coalesce(sum(subtotal) FILTER (WHERE collected), 0) AS collected,
               coalesce(sum(subtotal) FILTER (WHERE cancelled), 0) AS cancelled
        FROM base
        GROUP BY bucket
      ),
      mobile AS (
        SELECT method,
               count(*) AS orders,
               coalesce(sum(subtotal), 0) AS displayed,
               coalesce(sum(subtotal) FILTER (WHERE collected), 0) AS collected
        FROM base
        WHERE bucket = 'mobile_money'
        GROUP BY method
      )
      SELECT jsonb_build_object(
        'buckets', (
          SELECT coalesce(jsonb_agg(jsonb_build_object(
            'key', b.bucket,
            'orders', b.orders,
            'displayed', b.displayed,
            'collected', b.collected,
            'cancelled', b.cancelled,
            'pending', greatest(b.displayed - b.collected - b.cancelled, 0)
          ) ORDER BY b.displayed DESC), '[]'::jsonb)
          FROM buckets b
        ),
        'mobile_detail', (
          SELECT coalesce(jsonb_agg(jsonb_build_object(
            'method', m.method,
            'orders', m.orders,
            'displayed', m.displayed,
            'collected', m.collected
          ) ORDER BY m.displayed DESC), '[]'::jsonb)
          FROM mobile m
        ),
        'totals', (
          SELECT jsonb_build_object(
            'orders', coalesce(sum(orders), 0),
            'displayed', coalesce(sum(displayed), 0),
            'collected', coalesce(sum(collected), 0),
            'cancelled', coalesce(sum(cancelled), 0),
            'pending', greatest(coalesce(sum(displayed), 0) - coalesce(sum(collected), 0) - coalesce(sum(cancelled), 0), 0)
          )
          FROM buckets
        )
      )
    ),

    /* --- Transactions récentes, client anonymisé ------------------------- */
    'transactions', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'store_order_id', x.id,
        'order_id', x.order_id,
        'order_number', x.order_number,
        'customer_label', x.customer_label,
        'amount', x.subtotal,
        'currency', x.currency,
        'status', x.order_status,
        'payment_method', x.payment_method,
        'payment_status', x.payment_status,
        'created_at', x.created_at
      ) ORDER BY x.created_at DESC), '[]'::jsonb)
      FROM (
        SELECT so.id,
               so.order_id,
               o.order_number,
               so.subtotal,
               coalesce(nullif(so.currency, ''), v_currency) AS currency,
               so.order_status,
               o.payment_method,
               o.payment_status,
               so.created_at,
               CASE
                 WHEN btrim(o.customer_name) = '' THEN 'Client'
                 WHEN position(' ' IN btrim(o.customer_name)) > 0
                   THEN split_part(btrim(o.customer_name), ' ', 1)
                        || ' ' || upper(left(split_part(btrim(o.customer_name), ' ', 2), 1)) || '.'
                 ELSE upper(left(btrim(o.customer_name), 1)) || '.'
               END AS customer_label
        FROM public.store_orders so
        JOIN public.orders o ON o.id = so.order_id
        WHERE so.store_id = p_store_id
        ORDER BY so.created_at DESC
        LIMIT 30
      ) x
    ),

    /* --- À surveiller ---------------------------------------------------- */
    'watchlist', (
      WITH scoped AS (
        SELECT so.subtotal,
               so.created_at,
               public.finance_is_collected(so.order_status, o.payment_status) AS collected,
               so.order_status IN ('cancelled', 'returned') AS cancelled
        FROM public.store_orders so
        JOIN public.orders o ON o.id = so.order_id
        WHERE so.store_id = p_store_id
          AND so.created_at >= v_prev_start
          AND so.created_at < v_now + interval '1 day'
      ),
      revenue AS (
        SELECT
          coalesce(sum(subtotal) FILTER (
            WHERE collected AND created_at >= v_month_start
          ), 0) AS current_revenue,
          coalesce(sum(subtotal) FILTER (
            WHERE collected AND created_at >= v_prev_start AND created_at < v_month_start
          ), 0) AS previous_revenue,
          count(*) FILTER (
            WHERE collected AND created_at >= v_month_start
          ) AS current_orders,
          count(*) FILTER (
            WHERE collected AND created_at >= v_prev_start AND created_at < v_month_start
          ) AS previous_orders,
          coalesce(sum(subtotal) FILTER (
            WHERE cancelled AND created_at >= v_month_start
          ), 0) AS current_cancelled,
          coalesce(sum(subtotal) FILTER (
            WHERE cancelled AND created_at >= v_prev_start AND created_at < v_month_start
          ), 0) AS previous_cancelled
        FROM scoped
      ),
      out_of_stock AS (
        SELECT p.id, p.name, sum(oi.quantity)::integer AS sold
        FROM public.products p
        JOIN public.order_items oi ON oi.product_id = p.id
        JOIN public.store_orders so
          ON so.order_id = oi.order_id AND so.store_id = oi.store_id
        WHERE p.store_id = p_store_id
          AND p.track_inventory
          AND p.stock_quantity <= 0
          AND so.created_at >= v_now - interval '30 days'
        GROUP BY p.id, p.name
      )
      SELECT jsonb_build_object(
        'pending_48h', (
          SELECT jsonb_build_object(
            'count', count(*),
            'amount', coalesce(sum(so.subtotal), 0),
            'oldest_at', min(so.created_at)
          )
          FROM public.store_orders so
          JOIN public.orders o ON o.id = so.order_id
          WHERE so.store_id = p_store_id
            AND so.order_status IN ('pending', 'confirmed')
            AND so.created_at < v_now - interval '48 hours'
            AND NOT public.finance_is_collected(so.order_status, o.payment_status)
        ),
        'refunds', (
          SELECT jsonb_build_object(
            'count', count(*),
            'amount', coalesce(sum(subtotal), 0)
          )
          FROM public.store_orders
          WHERE store_id = p_store_id
            AND order_status IN ('cancelled', 'returned')
            AND created_at >= v_month_start
        ),
        'out_of_stock', (
          SELECT jsonb_build_object(
            'count', (SELECT count(*) FROM out_of_stock),
            'products', (
              SELECT coalesce(jsonb_agg(jsonb_build_object(
                'id', x.id,
                'name', x.name,
                'sold', x.sold
              ) ORDER BY x.sold DESC), '[]'::jsonb)
              FROM (SELECT * FROM out_of_stock ORDER BY sold DESC LIMIT 3) x
            )
          )
        ),
        'revenue', (
          SELECT jsonb_build_object(
            'current', r.current_revenue,
            'previous', r.previous_revenue,
            'change', CASE
              WHEN r.previous_revenue > 0
                THEN round((r.current_revenue - r.previous_revenue) / r.previous_revenue * 100, 1)
            END,
            'orders_change', CASE
              WHEN r.previous_orders > 0
                THEN round((r.current_orders - r.previous_orders)::numeric / r.previous_orders * 100, 1)
            END,
            'basket_change', CASE
              WHEN r.previous_orders > 0 AND r.previous_revenue > 0
                THEN round((
                  (r.current_revenue / nullif(r.current_orders, 0))
                  - (r.previous_revenue / r.previous_orders)
                ) / (r.previous_revenue / r.previous_orders) * 100, 1)
            END,
            'cancelled_change', CASE
              WHEN r.previous_cancelled > 0
                THEN round((r.current_cancelled - r.previous_cancelled) / r.previous_cancelled * 100, 1)
            END
          )
          FROM revenue r
        )
      )
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.finance_overview(uuid, integer)
  FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.finance_overview(uuid, integer)
  TO authenticated;

COMMENT ON FUNCTION public.finance_overview(uuid, integer) IS
  'Agrégats de la page Finances: KPI du mois, série journalière, classements produits, canaux, transactions et alertes.';
