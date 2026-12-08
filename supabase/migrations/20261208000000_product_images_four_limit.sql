-- But : plafonner à quatre les images d’un produit et protéger les nouveaux ajouts.
-- Risque : toute insertion au-delà de quatre images est refusée; les lignes existantes ne sont pas modifiées.
-- Impact : les suppressions restent possibles; le déclencheur par produit et son verrou sont conservés.

CREATE OR REPLACE FUNCTION public.enforce_product_images_limit()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
DECLARE
  image_count integer;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(NEW.product_id::text, 0)
  );

  SELECT count(*)
  INTO image_count
  FROM public.product_images AS image
  WHERE image.product_id = NEW.product_id;

  IF image_count >= 4 THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      MESSAGE = 'Un produit ne peut pas contenir plus de 4 images.';
  END IF;

  RETURN NEW;
END;
$function$;
