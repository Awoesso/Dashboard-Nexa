-- But: limiter à six images le nombre d’images associées à chaque produit.
-- Risque: refuser les insertions au-delà de six; un remplacement doit supprimer la ligne remplacée avant l’ajout.
-- Impact frontend: aucun changement direct; le service conserve l’ordre des images lors d’une édition.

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

  IF image_count >= 6 THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      MESSAGE = 'Un produit ne peut pas contenir plus de 6 images.';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS product_images_limit_before_insert
  ON public.product_images;

CREATE TRIGGER product_images_limit_before_insert
BEFORE INSERT ON public.product_images
FOR EACH ROW
EXECUTE FUNCTION public.enforce_product_images_limit();
