-- Tests rejouables locaux. Lancer uniquement sur la base locale.
BEGIN;

DO $$ BEGIN
  IF (SELECT count(*) FROM public.stores) < 2 THEN RAISE EXCEPTION 'seed stores missing'; END IF;
END $$;

SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '{"role":"anon","sub":"00000000-0000-0000-0000-000000000099"}';
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM public.product_images pi
    JOIN public.products p ON p.id=pi.product_id
    WHERE p.status='draft'
  ) THEN RAISE EXCEPTION 'anonymous can see draft image metadata'; END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000001"}';
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.products
    WHERE store_id=(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001')
  ) THEN RAISE EXCEPTION 'merchant A cannot read own products'; END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"00000000-0000-0000-0000-000000000002"}';
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM public.product_images pi
    JOIN public.products p ON p.id=pi.product_id
    WHERE p.store_id=(SELECT id FROM public.stores WHERE owner_id='00000000-0000-0000-0000-000000000001')
      AND pi.storage_bucket='product-covers-draft'
  ) THEN RAISE EXCEPTION 'merchant B can see merchant A draft metadata'; END IF;
END $$;
RESET ROLE;

SET LOCAL ROLE anon;
DO $$ BEGIN
  BEGIN
    TRUNCATE TABLE public.products;
    RAISE EXCEPTION 'anon truncate unexpectedly allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

ROLLBACK;
