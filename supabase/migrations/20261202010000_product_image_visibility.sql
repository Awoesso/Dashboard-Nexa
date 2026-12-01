-- But: masquer les métadonnées d'images de brouillon aux anonymes.
-- Risque: une policy trop large expose des brouillons; les objets publics restent téléchargeables par URL connue.
-- Impact frontend: le SELECT public ne renvoie que published + boutique active ou propriétaire.

DROP POLICY IF EXISTS product_images_public_read ON public.product_images;
CREATE POLICY product_images_read_visibility
ON public.product_images
FOR SELECT TO public
USING (
  EXISTS (
    SELECT 1
    FROM public.products p
    LEFT JOIN public.stores s ON s.id=p.store_id
    WHERE p.id=product_images.product_id
      AND (
        (p.status='published' AND s.status='active')
        OR (s.owner_id=(SELECT auth.uid()))
      )
  )
);
