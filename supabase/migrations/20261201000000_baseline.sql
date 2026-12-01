


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE EXTENSION IF NOT EXISTS "pg_net" WITH SCHEMA "extensions";






COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."archive_store_before_auth_user_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  UPDATE public.stores
  SET owner_id = NULL,
      status = 'inactive',
      updated_at = now()
  WHERE owner_id = OLD.id;

  RETURN OLD;
END;
$$;


ALTER FUNCTION "public"."archive_store_before_auth_user_delete"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."authenticated_mfa_requirement_met"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  SELECT
    COALESCE(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    OR NOT EXISTS (
      SELECT 1
      FROM auth.mfa_factors AS factor
      WHERE factor.user_id = auth.uid()
        AND factor.status = 'verified'
    );
$$;


ALTER FUNCTION "public"."authenticated_mfa_requirement_met"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_multivendor_order"("p_customer_name" "text", "p_customer_phone" "text", "p_shipping_address" "text", "p_items" "jsonb", "p_city" "text" DEFAULT 'Lomé'::"text", "p_notes" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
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
        payment_method, payment_status, order_status, customer_user_id
    )
    VALUES (
        v_order_id, v_order_number, trim(p_customer_name),
        trim(p_customer_phone), trim(p_shipping_address),
        coalesce(nullif(trim(p_city), ''), 'Lomé'), p_notes,
        0, 'XOF', 'cash_on_delivery', 'pending', 'pending', auth.uid()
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


ALTER FUNCTION "public"."create_multivendor_order"("p_customer_name" "text", "p_customer_phone" "text", "p_shipping_address" "text", "p_items" "jsonb", "p_city" "text", "p_notes" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_order_notification"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN

  INSERT INTO public.notifications (
    title,
    message,
    type,
    is_read,
    metadata
  )
  VALUES (
    'Nouvelle commande',
    'Commande ' || NEW.order_number ||
    ' reçue de ' || NEW.customer_name,
    'order',
    false,
    jsonb_build_object(
      'order_id', NEW.id,
      'order_number', NEW.order_number,
      'customer_name', NEW.customer_name,
      'customer_phone', NEW.customer_phone,
      'total_amount', NEW.total_amount,
      'currency', NEW.currency,
      'order_status', NEW.order_status
    )
  );

  RETURN NEW;

END;
$$;


ALTER FUNCTION "public"."create_order_notification"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_order_status_notification"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN

  IF OLD.order_status IS DISTINCT FROM NEW.order_status THEN

    INSERT INTO public.notifications (
      title,
      message,
      type,
      is_read,
      metadata
    )
    VALUES (
      'Commande mise à jour',
      'La commande ' || NEW.order_number ||
      ' est maintenant : ' || NEW.order_status,
      'order_status',
      false,
      jsonb_build_object(
        'order_id', NEW.id,
        'order_number', NEW.order_number,
        'old_status', OLD.order_status,
        'new_status', NEW.order_status
      )
    );

  END IF;

  RETURN NEW;

END;
$$;


ALTER FUNCTION "public"."create_order_status_notification"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."create_payment_notification"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN

  IF OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN

    INSERT INTO public.notifications (
      title,
      message,
      type,
      is_read,
      metadata
    )
    VALUES (
      'Paiement mis à jour',
      'Le paiement de la commande ' ||
      NEW.order_number ||
      ' est maintenant : ' ||
      NEW.payment_status,
      'payment',
      false,
      jsonb_build_object(
        'order_id', NEW.id,
        'order_number', NEW.order_number,
        'old_status', OLD.payment_status,
        'new_status', NEW.payment_status
      )
    );

  END IF;

  RETURN NEW;

END;
$$;


ALTER FUNCTION "public"."create_payment_notification"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_store_premium_settings"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF (
      NEW.banner_url IS NOT NULL
      OR NEW.primary_color IS DISTINCT FROM '#4F46E5'
      OR NEW.secondary_color IS DISTINCT FROM '#111827'
      OR NEW.font_family IS NOT NULL
    ) AND NOT public.has_store_feature(
      NEW.store_id, 'customize_theme'
    ) THEN
      RAISE EXCEPTION
        'Cette personnalisation nécessite un abonnement Premium.';
    END IF;

  ELSE
    IF (
      NEW.banner_url IS DISTINCT FROM OLD.banner_url
      OR NEW.primary_color IS DISTINCT FROM OLD.primary_color
      OR NEW.secondary_color IS DISTINCT FROM OLD.secondary_color
      OR NEW.font_family IS DISTINCT FROM OLD.font_family
    ) AND NOT public.has_store_feature(
      NEW.store_id, 'customize_theme'
    ) THEN
      RAISE EXCEPTION
        'Cette personnalisation nécessite un abonnement Premium.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."guard_store_premium_settings"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."guard_store_template_assignment"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  v_access_tier text;
  v_is_published boolean;
BEGIN
  SELECT t.access_tier, t.is_published
    INTO v_access_tier, v_is_published
  FROM public.store_templates t
  WHERE t.id = NEW.template_id;

  IF NOT FOUND OR v_is_published IS NOT TRUE THEN
    RAISE EXCEPTION 'Ce template n''est pas disponible.';
  END IF;

  IF v_access_tier = 'premium'
     AND NOT public.has_store_feature(
       NEW.store_id, 'premium_templates'
     ) THEN
    RAISE EXCEPTION
      'Ce template nécessite un abonnement Premium.';
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."guard_store_template_assignment"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  insert into public.profiles (
    id,
    first_name,
    last_name
  )
  values (
    new.id,
    new.raw_user_meta_data ->> 'first_name',
    new.raw_user_meta_data ->> 'last_name'
  );

  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."has_store_feature"("p_store_id" "uuid", "p_feature" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores s
    JOIN public.subscriptions sub
      ON sub.store_id = s.id
    JOIN public.plans p
      ON p.id = sub.plan_id
    WHERE s.id = p_store_id
      AND s.owner_id = (SELECT auth.uid())
      AND sub.status IN ('active', 'trialing')
      AND (
        sub.current_period_end IS NULL
        OR sub.current_period_end > now()
      )
      AND p.is_active = true
      AND COALESCE((p.features ->> p_feature)::boolean, false)
  );
$$;


ALTER FUNCTION "public"."has_store_feature"("p_store_id" "uuid", "p_feature" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."initialize_auth_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DECLARE
  first_name text := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'first_name', '')), '');
  last_name text := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'last_name', '')), '');
  full_name text := NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', '')), '');
  created_store_id uuid;
BEGIN
  IF first_name IS NULL AND full_name IS NOT NULL THEN
    first_name := split_part(full_name, ' ', 1);
  END IF;

  IF last_name IS NULL AND full_name IS NOT NULL THEN
    last_name := NULLIF(btrim(substr(full_name, length(split_part(full_name, ' ', 1)) + 1)), '');
  END IF;

  INSERT INTO public.profiles (id, first_name, last_name, store_name, created_at, updated_at)
  VALUES (
    NEW.id,
    first_name,
    last_name,
    COALESCE(NULLIF(btrim(first_name || ' ' || COALESCE(last_name, '')), ''), 'Ma boutique'),
    now(),
    now()
  )
  ON CONFLICT DO NOTHING;

  INSERT INTO public.stores (owner_id, name, slug, country, currency, language, timezone)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(btrim(first_name || ' ' || COALESCE(last_name, '')), ''), 'Ma boutique'),
    'store-' || replace(NEW.id::text, '-', ''),
    '',
    'XOF',
    'French',
    'Africa/Lome'
  )
  ON CONFLICT (owner_id) DO NOTHING
  RETURNING id INTO created_store_id;

  IF created_store_id IS NOT NULL THEN
    INSERT INTO public.store_settings (store_id)
    VALUES (created_store_id)
    ON CONFLICT (store_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."initialize_auth_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."owns_store"("p_store_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.stores s
        WHERE s.id = p_store_id
          AND s.owner_id = (SELECT auth.uid())
    );
$$;


ALTER FUNCTION "public"."owns_store"("p_store_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."ai_usage" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "store_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "feature" "text" NOT NULL,
    "model" "text",
    "input_tokens" integer DEFAULT 0 NOT NULL,
    "output_tokens" integer DEFAULT 0 NOT NULL,
    "request_count" integer DEFAULT 1 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "ai_usage_input_tokens_check" CHECK (("input_tokens" >= 0)),
    CONSTRAINT "ai_usage_output_tokens_check" CHECK (("output_tokens" >= 0)),
    CONSTRAINT "ai_usage_request_count_check" CHECK (("request_count" > 0))
);


ALTER TABLE "public"."ai_usage" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "title" "text" NOT NULL,
    "message" "text" NOT NULL,
    "type" "text" DEFAULT 'order'::"text" NOT NULL,
    "is_read" boolean DEFAULT false NOT NULL,
    "metadata" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "recipient_id" "uuid",
    "dedupe_key" "text"
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."order_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "product_id" "uuid",
    "product_name" "text" NOT NULL,
    "unit_price" numeric(12,2) NOT NULL,
    "quantity" integer NOT NULL,
    "selected_variant" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "store_id" "uuid",
    CONSTRAINT "order_items_quantity_check" CHECK (("quantity" > 0))
);


ALTER TABLE "public"."order_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_number" "text" NOT NULL,
    "customer_name" "text" NOT NULL,
    "customer_phone" "text" NOT NULL,
    "shipping_address" "text" NOT NULL,
    "city" "text" DEFAULT 'Lomé'::"text" NOT NULL,
    "total_amount" numeric(12,2) NOT NULL,
    "currency" "text" DEFAULT 'XOF'::"text" NOT NULL,
    "payment_method" "text" DEFAULT 'cash_on_delivery'::"text" NOT NULL,
    "payment_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "order_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "notes" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "customer_user_id" "uuid"
);


ALTER TABLE "public"."orders" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."plans" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "price_monthly" integer DEFAULT 0 NOT NULL,
    "price_yearly" integer DEFAULT 0 NOT NULL,
    "currency" "text" DEFAULT 'XOF'::"text" NOT NULL,
    "features" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "limits" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "plans_price_monthly_check" CHECK (("price_monthly" >= 0)),
    CONSTRAINT "plans_price_yearly_check" CHECK (("price_yearly" >= 0))
);


ALTER TABLE "public"."plans" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."product_files" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid" NOT NULL,
    "file_name" "text" NOT NULL,
    "file_path" "text" NOT NULL,
    "file_size" bigint,
    "mime_type" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."product_files" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."product_images" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid" NOT NULL,
    "storage_path" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."product_images" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."products" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "description" "text",
    "category" "text",
    "price" numeric(12,2) DEFAULT 0 NOT NULL,
    "currency" "text" DEFAULT 'XOF'::"text" NOT NULL,
    "cover_image_url" "text",
    "status" "text" DEFAULT 'draft'::"text" NOT NULL,
    "sales_count" integer DEFAULT 0 NOT NULL,
    "view_count" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "compare_price" numeric,
    "store_id" "uuid",
    CONSTRAINT "products_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'published'::"text", 'archived'::"text"])))
);


ALTER TABLE "public"."products" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "first_name" "text",
    "last_name" "text",
    "avatar_url" "text",
    "phone" "text",
    "store_name" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "bio" "text"
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."push_subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "endpoint" "text" NOT NULL,
    "p256dh" "text" NOT NULL,
    "auth" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."push_subscriptions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_orders" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "order_id" "uuid" NOT NULL,
    "store_id" "uuid" NOT NULL,
    "subtotal" numeric(12,2) DEFAULT 0 NOT NULL,
    "currency" "text" DEFAULT 'XOF'::"text" NOT NULL,
    "order_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "store_orders_subtotal_nonnegative" CHECK (("subtotal" >= (0)::numeric))
);


ALTER TABLE "public"."store_orders" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_settings" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "store_id" "uuid" NOT NULL,
    "country" "text" DEFAULT 'TG'::"text" NOT NULL,
    "currency" "text" DEFAULT 'XOF'::"text" NOT NULL,
    "language" "text" DEFAULT 'fr'::"text" NOT NULL,
    "timezone" "text" DEFAULT 'Africa/Lome'::"text" NOT NULL,
    "banner_url" "text",
    "primary_color" "text" DEFAULT '#4F46E5'::"text" NOT NULL,
    "secondary_color" "text" DEFAULT '#111827'::"text" NOT NULL,
    "font_family" "text",
    "social_links" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "delivery_settings" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "payment_settings" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."store_settings" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_template_assignments" (
    "store_id" "uuid" NOT NULL,
    "template_id" "uuid" NOT NULL,
    "customizations" "jsonb" DEFAULT '{}'::"jsonb" NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."store_template_assignments" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."store_templates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "code" "text" NOT NULL,
    "name" "text" NOT NULL,
    "category" "text" NOT NULL,
    "description" "text",
    "preview_image_url" "text",
    "access_tier" "text" DEFAULT 'free'::"text" NOT NULL,
    "is_published" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "store_templates_access_tier_check" CHECK (("access_tier" = ANY (ARRAY['free'::"text", 'premium'::"text"])))
);


ALTER TABLE "public"."store_templates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."stores" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "owner_id" "uuid",
    "name" "text" NOT NULL,
    "slug" "text" NOT NULL,
    "description" "text",
    "logo_url" "text",
    "status" "text" DEFAULT 'active'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "country" "text" DEFAULT 'Togo'::"text" NOT NULL,
    "currency" "text" DEFAULT 'XOF'::"text" NOT NULL,
    "language" "text" DEFAULT 'French'::"text" NOT NULL,
    "timezone" "text" DEFAULT 'Africa/Lome'::"text" NOT NULL,
    CONSTRAINT "stores_name_not_empty" CHECK (("length"(TRIM(BOTH FROM "name")) > 0)),
    CONSTRAINT "stores_slug_not_empty" CHECK (("length"(TRIM(BOTH FROM "slug")) > 0))
);


ALTER TABLE "public"."stores" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."subscription_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "subscription_id" "uuid",
    "store_id" "uuid",
    "provider" "text",
    "provider_event_id" "text",
    "event_type" "text" NOT NULL,
    "amount" integer,
    "currency" "text" DEFAULT 'XOF'::"text" NOT NULL,
    "status" "text" DEFAULT 'received'::"text" NOT NULL,
    "payload" "jsonb",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."subscription_events" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."subscriptions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "store_id" "uuid" NOT NULL,
    "plan_id" "uuid" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "billing_interval" "text" NOT NULL,
    "provider" "text",
    "provider_customer_id" "text",
    "provider_subscription_id" "text",
    "current_period_start" timestamp with time zone,
    "current_period_end" timestamp with time zone,
    "cancel_at_period_end" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "subscriptions_billing_interval_check" CHECK (("billing_interval" = ANY (ARRAY['monthly'::"text", 'yearly'::"text"]))),
    CONSTRAINT "subscriptions_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'trialing'::"text", 'active'::"text", 'past_due'::"text", 'canceled'::"text", 'expired'::"text"])))
);


ALTER TABLE "public"."subscriptions" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."vendor_orders" WITH ("security_invoker"='true') AS
 SELECT "so"."id" AS "store_order_id",
    "so"."order_id",
    "so"."store_id",
    "so"."order_status",
    "so"."subtotal" AS "store_total",
    "so"."currency" AS "store_currency",
    "so"."created_at" AS "store_order_created_at",
    "o"."order_number",
    "o"."customer_name",
    "o"."customer_phone",
    "o"."shipping_address",
    "o"."city",
    "o"."notes",
    "o"."payment_method",
    "o"."payment_status",
    "o"."total_amount" AS "full_order_total",
    "o"."currency" AS "order_currency",
    "o"."created_at" AS "order_created_at"
   FROM ("public"."store_orders" "so"
     JOIN "public"."orders" "o" ON (("o"."id" = "so"."order_id")));


ALTER VIEW "public"."vendor_orders" OWNER TO "postgres";


ALTER TABLE ONLY "public"."ai_usage"
    ADD CONSTRAINT "ai_usage_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_order_number_key" UNIQUE ("order_number");



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."plans"
    ADD CONSTRAINT "plans_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."plans"
    ADD CONSTRAINT "plans_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."product_files"
    ADD CONSTRAINT "product_files_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."product_images"
    ADD CONSTRAINT "product_images_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_endpoint_key" UNIQUE ("endpoint");



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_orders"
    ADD CONSTRAINT "store_orders_one_per_store" UNIQUE ("order_id", "store_id");



ALTER TABLE ONLY "public"."store_orders"
    ADD CONSTRAINT "store_orders_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_settings"
    ADD CONSTRAINT "store_settings_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."store_settings"
    ADD CONSTRAINT "store_settings_store_id_key" UNIQUE ("store_id");



ALTER TABLE ONLY "public"."store_template_assignments"
    ADD CONSTRAINT "store_template_assignments_pkey" PRIMARY KEY ("store_id");



ALTER TABLE ONLY "public"."store_templates"
    ADD CONSTRAINT "store_templates_code_key" UNIQUE ("code");



ALTER TABLE ONLY "public"."store_templates"
    ADD CONSTRAINT "store_templates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."stores"
    ADD CONSTRAINT "stores_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."stores"
    ADD CONSTRAINT "stores_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."subscription_events"
    ADD CONSTRAINT "subscription_events_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."subscription_events"
    ADD CONSTRAINT "subscription_events_provider_provider_event_id_key" UNIQUE ("provider", "provider_event_id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id");



CREATE INDEX "ai_usage_store_date_idx" ON "public"."ai_usage" USING "btree" ("store_id", "created_at");



CREATE INDEX "notifications_created_at_idx" ON "public"."notifications" USING "btree" ("created_at" DESC);



CREATE UNIQUE INDEX "notifications_dedupe_key_unique" ON "public"."notifications" USING "btree" ("dedupe_key") WHERE ("dedupe_key" IS NOT NULL);



CREATE INDEX "notifications_is_read_idx" ON "public"."notifications" USING "btree" ("is_read");



CREATE INDEX "notifications_recipient_id_idx" ON "public"."notifications" USING "btree" ("recipient_id");



CREATE INDEX "notifications_type_idx" ON "public"."notifications" USING "btree" ("type");



CREATE INDEX "order_items_order_id_idx" ON "public"."order_items" USING "btree" ("order_id");



CREATE INDEX "order_items_product_id_idx" ON "public"."order_items" USING "btree" ("product_id");



CREATE INDEX "order_items_store_id_idx" ON "public"."order_items" USING "btree" ("store_id");



CREATE INDEX "orders_created_at_idx" ON "public"."orders" USING "btree" ("created_at" DESC);



CREATE INDEX "orders_customer_phone_idx" ON "public"."orders" USING "btree" ("customer_phone");



CREATE INDEX "orders_customer_user_id_idx" ON "public"."orders" USING "btree" ("customer_user_id");



CREATE INDEX "orders_payment_status_idx" ON "public"."orders" USING "btree" ("payment_status");



CREATE INDEX "orders_status_idx" ON "public"."orders" USING "btree" ("order_status");



CREATE INDEX "product_files_product_id_idx" ON "public"."product_files" USING "btree" ("product_id");



CREATE INDEX "products_created_at_idx" ON "public"."products" USING "btree" ("created_at" DESC);



CREATE INDEX "products_status_idx" ON "public"."products" USING "btree" ("status");



CREATE INDEX "products_store_id_idx" ON "public"."products" USING "btree" ("store_id");



CREATE UNIQUE INDEX "profiles_id_unique_idx" ON "public"."profiles" USING "btree" ("id");



CREATE INDEX "push_subscriptions_user_id_idx" ON "public"."push_subscriptions" USING "btree" ("user_id");



CREATE INDEX "store_orders_order_id_idx" ON "public"."store_orders" USING "btree" ("order_id");



CREATE INDEX "store_orders_status_idx" ON "public"."store_orders" USING "btree" ("order_status");



CREATE INDEX "store_orders_store_id_idx" ON "public"."store_orders" USING "btree" ("store_id");



CREATE UNIQUE INDEX "stores_owner_id_unique" ON "public"."stores" USING "btree" ("owner_id");



CREATE INDEX "stores_status_idx" ON "public"."stores" USING "btree" ("status");



CREATE INDEX "subscriptions_period_idx" ON "public"."subscriptions" USING "btree" ("current_period_end");



CREATE INDEX "subscriptions_store_status_idx" ON "public"."subscriptions" USING "btree" ("store_id", "status");



CREATE OR REPLACE TRIGGER "guard_store_premium_settings_trigger" BEFORE INSERT OR UPDATE ON "public"."store_settings" FOR EACH ROW EXECUTE FUNCTION "public"."guard_store_premium_settings"();



CREATE OR REPLACE TRIGGER "guard_store_template_assignment_trigger" BEFORE INSERT OR UPDATE ON "public"."store_template_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."guard_store_template_assignment"();



CREATE OR REPLACE TRIGGER "order_created_notification" AFTER INSERT ON "public"."orders" FOR EACH ROW EXECUTE FUNCTION "public"."create_order_notification"();



CREATE OR REPLACE TRIGGER "order_status_notification" AFTER UPDATE OF "order_status" ON "public"."orders" FOR EACH ROW EXECUTE FUNCTION "public"."create_order_status_notification"();



CREATE OR REPLACE TRIGGER "payment_status_notification" AFTER UPDATE OF "payment_status" ON "public"."orders" FOR EACH ROW EXECUTE FUNCTION "public"."create_payment_notification"();



CREATE OR REPLACE TRIGGER "products_updated_at" BEFORE UPDATE ON "public"."products" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



CREATE OR REPLACE TRIGGER "profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at"();



ALTER TABLE ONLY "public"."ai_usage"
    ADD CONSTRAINT "ai_usage_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."ai_usage"
    ADD CONSTRAINT "ai_usage_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE NOT VALID;



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."order_items"
    ADD CONSTRAINT "order_items_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE SET NULL NOT VALID;



ALTER TABLE ONLY "public"."orders"
    ADD CONSTRAINT "orders_customer_user_id_fkey" FOREIGN KEY ("customer_user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL NOT VALID;



ALTER TABLE ONLY "public"."product_files"
    ADD CONSTRAINT "product_files_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."product_images"
    ADD CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE SET NULL NOT VALID;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_auth_users_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."push_subscriptions"
    ADD CONSTRAINT "push_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."store_orders"
    ADD CONSTRAINT "store_orders_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."store_orders"
    ADD CONSTRAINT "store_orders_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."store_settings"
    ADD CONSTRAINT "store_settings_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."store_template_assignments"
    ADD CONSTRAINT "store_template_assignments_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."store_template_assignments"
    ADD CONSTRAINT "store_template_assignments_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "public"."store_templates"("id");



ALTER TABLE ONLY "public"."stores"
    ADD CONSTRAINT "stores_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."subscription_events"
    ADD CONSTRAINT "subscription_events_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."subscription_events"
    ADD CONSTRAINT "subscription_events_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id");



ALTER TABLE ONLY "public"."subscriptions"
    ADD CONSTRAINT "subscriptions_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE CASCADE;



CREATE POLICY "Users can create own push subscriptions" ON "public"."push_subscriptions" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete own push subscriptions" ON "public"."push_subscriptions" FOR DELETE TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can read own push subscriptions" ON "public"."push_subscriptions" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own push subscriptions" ON "public"."push_subscriptions" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



ALTER TABLE "public"."ai_usage" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "ai_usage_owner_read" ON "public"."ai_usage" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) AND (EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "ai_usage"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "mfa_assurance_guard" ON "public"."notifications" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."order_items" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."orders" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."product_files" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."product_images" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."products" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."profiles" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."push_subscriptions" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."store_orders" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."store_settings" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



CREATE POLICY "mfa_assurance_guard" ON "public"."stores" AS RESTRICTIVE TO "authenticated" USING ("public"."authenticated_mfa_requirement_met"()) WITH CHECK ("public"."authenticated_mfa_requirement_met"());



ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "notifications_recipient_read" ON "public"."notifications" FOR SELECT TO "authenticated" USING (("recipient_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "notifications_recipient_update" ON "public"."notifications" FOR UPDATE TO "authenticated" USING (("recipient_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("recipient_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."order_items" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "order_items_customer_read" ON "public"."order_items" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."orders" "o"
  WHERE (("o"."id" = "order_items"."order_id") AND ("o"."customer_user_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "order_items_vendor_read" ON "public"."order_items" FOR SELECT TO "authenticated" USING ((("store_id" IS NOT NULL) AND "public"."owns_store"("store_id")));



ALTER TABLE "public"."orders" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "orders_customer_read" ON "public"."orders" FOR SELECT TO "authenticated" USING (("customer_user_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "orders_vendor_read" ON "public"."orders" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."store_orders" "so"
  WHERE (("so"."order_id" = "orders"."id") AND "public"."owns_store"("so"."store_id")))));



ALTER TABLE "public"."plans" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "plans_read_active" ON "public"."plans" FOR SELECT TO "authenticated", "anon" USING (("is_active" = true));



ALTER TABLE "public"."product_files" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "product_files_owner_delete" ON "public"."product_files" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_files"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id")))));



CREATE POLICY "product_files_owner_insert" ON "public"."product_files" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_files"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id")))));



CREATE POLICY "product_files_owner_read" ON "public"."product_files" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_files"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id")))));



CREATE POLICY "product_files_owner_update" ON "public"."product_files" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_files"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_files"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id")))));



ALTER TABLE "public"."product_images" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "product_images_owner_delete" ON "public"."product_images" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_images"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id")))));



CREATE POLICY "product_images_owner_insert" ON "public"."product_images" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_images"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id")))));



CREATE POLICY "product_images_owner_update" ON "public"."product_images" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_images"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id"))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."products" "p"
  WHERE (("p"."id" = "product_images"."product_id") AND ("p"."store_id" IS NOT NULL) AND "public"."owns_store"("p"."store_id")))));



CREATE POLICY "product_images_public_read" ON "public"."product_images" FOR SELECT USING (true);



ALTER TABLE "public"."products" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "products_public_read" ON "public"."products" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "products_select_scope_guard" ON "public"."products" AS RESTRICTIVE FOR SELECT USING (((("status" = 'published'::"text") AND (("store_id" IS NULL) OR (EXISTS ( SELECT 1
   FROM "public"."stores" "store"
  WHERE (("store"."id" = "products"."store_id") AND ("store"."status" = 'active'::"text")))))) OR (EXISTS ( SELECT 1
   FROM "public"."stores" "store"
  WHERE (("store"."id" = "products"."store_id") AND ("store"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))));



CREATE POLICY "products_vendor_delete" ON "public"."products" FOR DELETE TO "authenticated" USING ((("store_id" IS NOT NULL) AND "public"."owns_store"("store_id")));



CREATE POLICY "products_vendor_insert" ON "public"."products" FOR INSERT TO "authenticated" WITH CHECK ((("store_id" IS NOT NULL) AND "public"."owns_store"("store_id")));



CREATE POLICY "products_vendor_update" ON "public"."products" FOR UPDATE TO "authenticated" USING ((("store_id" IS NOT NULL) AND "public"."owns_store"("store_id"))) WITH CHECK ((("store_id" IS NOT NULL) AND "public"."owns_store"("store_id")));



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_owner_scope_guard" ON "public"."profiles" AS RESTRICTIVE USING (("id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "profiles_owner_select" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "profiles_owner_update" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "profiles_select_own" ON "public"."profiles" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "id"));



CREATE POLICY "profiles_update_own" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));



ALTER TABLE "public"."push_subscriptions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."store_orders" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "store_orders_vendor_read" ON "public"."store_orders" FOR SELECT TO "authenticated" USING ("public"."owns_store"("store_id"));



CREATE POLICY "store_orders_vendor_update" ON "public"."store_orders" FOR UPDATE TO "authenticated" USING ("public"."owns_store"("store_id")) WITH CHECK ("public"."owns_store"("store_id"));



ALTER TABLE "public"."store_settings" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "store_settings_owner_insert" ON "public"."store_settings" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_settings"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "store_settings_owner_read" ON "public"."store_settings" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_settings"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "store_settings_owner_update" ON "public"."store_settings" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_settings"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_settings"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



ALTER TABLE "public"."store_template_assignments" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."store_templates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."stores" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "stores_owner_insert" ON "public"."stores" FOR INSERT TO "authenticated" WITH CHECK (("owner_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "stores_owner_read" ON "public"."stores" FOR SELECT TO "authenticated" USING (("owner_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "stores_owner_update" ON "public"."stores" FOR UPDATE TO "authenticated" USING (("owner_id" = ( SELECT "auth"."uid"() AS "uid"))) WITH CHECK (("owner_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "stores_public_read" ON "public"."stores" FOR SELECT TO "authenticated", "anon" USING (("status" = 'active'::"text"));



ALTER TABLE "public"."subscription_events" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."subscriptions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "subscriptions_owner_read" ON "public"."subscriptions" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "subscriptions"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "template_assignment_owner_insert" ON "public"."store_template_assignments" FOR INSERT TO "authenticated" WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_template_assignments"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "template_assignment_owner_read" ON "public"."store_template_assignments" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_template_assignments"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "template_assignment_owner_update" ON "public"."store_template_assignments" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_template_assignments"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid")))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."stores" "s"
  WHERE (("s"."id" = "store_template_assignments"."store_id") AND ("s"."owner_id" = ( SELECT "auth"."uid"() AS "uid"))))));



CREATE POLICY "templates_read_published" ON "public"."store_templates" FOR SELECT TO "authenticated", "anon" USING (("is_published" = true));





ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";






ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."notifications";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."order_items";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."orders";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."product_files";



ALTER PUBLICATION "supabase_realtime" ADD TABLE ONLY "public"."products";






GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






















































































































































REVOKE ALL ON FUNCTION "public"."archive_store_before_auth_user_delete"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."archive_store_before_auth_user_delete"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."authenticated_mfa_requirement_met"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."authenticated_mfa_requirement_met"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."authenticated_mfa_requirement_met"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_multivendor_order"("p_customer_name" "text", "p_customer_phone" "text", "p_shipping_address" "text", "p_items" "jsonb", "p_city" "text", "p_notes" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_multivendor_order"("p_customer_name" "text", "p_customer_phone" "text", "p_shipping_address" "text", "p_items" "jsonb", "p_city" "text", "p_notes" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."create_multivendor_order"("p_customer_name" "text", "p_customer_phone" "text", "p_shipping_address" "text", "p_items" "jsonb", "p_city" "text", "p_notes" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_multivendor_order"("p_customer_name" "text", "p_customer_phone" "text", "p_shipping_address" "text", "p_items" "jsonb", "p_city" "text", "p_notes" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_order_notification"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_order_notification"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_order_status_notification"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_order_status_notification"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."create_payment_notification"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."create_payment_notification"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."guard_store_premium_settings"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."guard_store_premium_settings"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."guard_store_template_assignment"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."guard_store_template_assignment"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."handle_new_user"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."has_store_feature"("p_store_id" "uuid", "p_feature" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."has_store_feature"("p_store_id" "uuid", "p_feature" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."has_store_feature"("p_store_id" "uuid", "p_feature" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."initialize_auth_user"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."initialize_auth_user"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."owns_store"("p_store_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."owns_store"("p_store_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."owns_store"("p_store_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."rls_auto_enable"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."update_updated_at"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."update_updated_at"() TO "service_role";


















GRANT ALL ON TABLE "public"."ai_usage" TO "anon";
GRANT ALL ON TABLE "public"."ai_usage" TO "authenticated";
GRANT ALL ON TABLE "public"."ai_usage" TO "service_role";



GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."notifications" TO "anon";
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE "public"."notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."notifications" TO "service_role";



GRANT UPDATE("is_read") ON TABLE "public"."notifications" TO "authenticated";



GRANT SELECT,MAINTAIN ON TABLE "public"."order_items" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."order_items" TO "authenticated";
GRANT ALL ON TABLE "public"."order_items" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."orders" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."orders" TO "authenticated";
GRANT ALL ON TABLE "public"."orders" TO "service_role";



GRANT ALL ON TABLE "public"."plans" TO "anon";
GRANT ALL ON TABLE "public"."plans" TO "authenticated";
GRANT ALL ON TABLE "public"."plans" TO "service_role";



GRANT ALL ON TABLE "public"."product_files" TO "service_role";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."product_files" TO "authenticated";



GRANT ALL ON TABLE "public"."product_images" TO "service_role";
GRANT SELECT ON TABLE "public"."product_images" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."product_images" TO "authenticated";



GRANT ALL ON TABLE "public"."products" TO "anon";
GRANT ALL ON TABLE "public"."products" TO "authenticated";
GRANT ALL ON TABLE "public"."products" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."push_subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."push_subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."push_subscriptions" TO "service_role";



GRANT SELECT,MAINTAIN ON TABLE "public"."store_orders" TO "anon";
GRANT SELECT,MAINTAIN ON TABLE "public"."store_orders" TO "authenticated";
GRANT ALL ON TABLE "public"."store_orders" TO "service_role";



GRANT UPDATE("order_status") ON TABLE "public"."store_orders" TO "authenticated";



GRANT ALL ON TABLE "public"."store_settings" TO "anon";
GRANT ALL ON TABLE "public"."store_settings" TO "authenticated";
GRANT ALL ON TABLE "public"."store_settings" TO "service_role";



GRANT ALL ON TABLE "public"."store_template_assignments" TO "anon";
GRANT ALL ON TABLE "public"."store_template_assignments" TO "authenticated";
GRANT ALL ON TABLE "public"."store_template_assignments" TO "service_role";



GRANT ALL ON TABLE "public"."store_templates" TO "anon";
GRANT ALL ON TABLE "public"."store_templates" TO "authenticated";
GRANT ALL ON TABLE "public"."store_templates" TO "service_role";



GRANT ALL ON TABLE "public"."stores" TO "anon";
GRANT ALL ON TABLE "public"."stores" TO "authenticated";
GRANT ALL ON TABLE "public"."stores" TO "service_role";



GRANT UPDATE("name") ON TABLE "public"."stores" TO "authenticated";



GRANT UPDATE("slug") ON TABLE "public"."stores" TO "authenticated";



GRANT UPDATE("description") ON TABLE "public"."stores" TO "authenticated";



GRANT UPDATE("logo_url") ON TABLE "public"."stores" TO "authenticated";



GRANT ALL ON TABLE "public"."subscription_events" TO "anon";
GRANT ALL ON TABLE "public"."subscription_events" TO "authenticated";
GRANT ALL ON TABLE "public"."subscription_events" TO "service_role";



GRANT ALL ON TABLE "public"."subscriptions" TO "anon";
GRANT ALL ON TABLE "public"."subscriptions" TO "authenticated";
GRANT ALL ON TABLE "public"."subscriptions" TO "service_role";



GRANT ALL ON TABLE "public"."vendor_orders" TO "anon";
GRANT ALL ON TABLE "public"."vendor_orders" TO "authenticated";
GRANT ALL ON TABLE "public"."vendor_orders" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";


-- Origin: production baseline plus missing local replay objects.
-- Auth and Storage objects are managed outside the application schema and are
-- not always included in an ordinary pg_dump.

DROP TRIGGER IF EXISTS on_auth_user_created_initialize_profile_store ON auth.users;
CREATE TRIGGER on_auth_user_created_initialize_profile_store
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.initialize_auth_user();

DROP TRIGGER IF EXISTS archive_store_before_auth_user_delete ON auth.users;
CREATE TRIGGER archive_store_before_auth_user_delete
BEFORE DELETE ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.archive_store_before_auth_user_delete();

DROP EVENT TRIGGER IF EXISTS ensure_rls;
CREATE EVENT TRIGGER ensure_rls
ON ddl_command_end
EXECUTE FUNCTION public.rls_auto_enable();

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES
  (
    'product-covers',
    'product-covers',
    true,
    3145728,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'product-covers-draft',
    'product-covers-draft',
    false,
    3145728,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'product-files',
    'product-files',
    false,
    52428800,
    ARRAY[
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed',
      'application/epub+zip',
      'audio/mpeg',
      'video/mp4'
    ]
  ),
  (
    'avatars',
    'avatars',
    true,
    2097152,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;
