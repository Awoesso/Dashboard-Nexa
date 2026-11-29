/*
PROPOSITION SQL SEULEMENT — NE PAS EXÉCUTER.

Ce fichier est volontairement hors de supabase/migrations et ne contient aucune
instruction SQL exécutable (tout son contenu est dans ce commentaire). Il ne
devient pas une migration définitive tant que les schemas, contraintes,
policies, grants et données de staging n'ont pas été vérifiés. Le SQL ci-dessous
est un canevas à adapter après cette vérification; il n'a pas été appliqué ni
validé contre la base.

PRÉREQUIS
- Confirmer que product_images n'a pas encore bucket_id et que file_path/storage_path
  sont bien les colonnes de product_files.
- La section de compatibilité product_files suppose une baseline avec file_path;
  la désactiver dans un replay local qui ne crée que storage_path.
- Confirmer le nom de la policy Storage à remplacer et les autres policies existantes.
- Confirmer les grants, RLS de products/stores et les index avec la baseline exacte.
- Vérifier qu'aucun nom de policy ci-dessous ne collisionne avec un objet métier.
- Les policies d'objet calculent le propriétaire métier par products -> stores.
  owner / owner_id de storage.objects ne sont jamais utilisés comme propriétaire métier.

1. PARAMÈTRES DES BUCKETS (5 MiB / 50 MiB / 2 MiB en octets)

INSERT INTO storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-covers', 'product-covers', true, 5242880,
   ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('product-covers-draft', 'product-covers-draft', false, 5242880,
   ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('product-files', 'product-files', false, 52428800,
   ARRAY[
     'application/pdf', 'application/zip', 'application/x-zip-compressed',
     'image/jpeg', 'image/png', 'image/webp', 'text/plain'
   ]),
  ('avatars', 'avatars', true, 2097152,
   ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

L'upsert des métadonnées de bucket est intentionnel et doit être approuvé
après baseline. Il n'accorde aucune permission Storage par lui-même.

2. IDENTIFIER LE BUCKET DES LIGNES product_images

ALTER TABLE public.product_images
  ADD COLUMN IF NOT EXISTS bucket_id text NOT NULL DEFAULT 'product-covers';

-- Après vérification d'absence de contrainte équivalente et de valeurs hors liste :
ALTER TABLE public.product_images
  ADD CONSTRAINT product_images_bucket_id_allowed
  CHECK (bucket_id IN ('product-covers', 'product-covers-draft')) NOT VALID;
ALTER TABLE public.product_images
  VALIDATE CONSTRAINT product_images_bucket_id_allowed;

-- Le DEFAULT conserve les anciennes lignes dans product-covers.
-- Ne pas marquer des brouillons existants comme privés sans copie réelle des objets.

3. VISIBILITÉ DES MÉTADONNÉES IMAGES

-- Le nom de policy est issu de la baseline observée; confirmer avant remplacement.
DROP POLICY IF EXISTS product_images_public_read ON public.product_images;
CREATE POLICY product_images_published_read
ON public.product_images
FOR SELECT TO anon, authenticated
USING (
  (
    bucket_id = 'product-covers'
    AND EXISTS (
      SELECT 1
      FROM public.products AS p
      JOIN public.stores AS s ON s.id = p.store_id
      WHERE p.id = product_images.product_id
        AND p.status = 'published'
        AND s.status = 'active'
    )
  )
  OR EXISTS (
    SELECT 1
    FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id = product_images.product_id
      AND s.owner_id = (SELECT auth.uid())
  )
);

-- La branche propriétaire authentifiée permet de lire bucket_id/path de ses drafts.
-- Aucun anon ne reçoit un chemin product-covers-draft. Ne pas accorder UPDATE client
-- si la promotion est faite par une Edge Function/service contrôlé.

4. CONTRÔLE COMMUN DES CHEMINS PRODUIT

Les expressions de policies ci-dessous acceptent uniquement ces deux conventions :
  historique : products/{product_id}/{filename} (2 dossiers, 2e = p.id)
  nouvelle   : {store_id}/{product_id}/{filename} (2 dossiers, 1er = s.id,
               2e = p.id)
Dans chaque EXISTS, inclure :
  cardinality(storage.foldername(name)) = 2
  AND (
    (
      (storage.foldername(name))[1] = 'products'
      AND (storage.foldername(name))[2] = p.id::text
    )
    OR
    (
      (storage.foldername(name))[1] = s.id::text
      AND (storage.foldername(name))[2] = p.id::text
    )
  )
Pour la forme nouvelle, vérifier également p.store_id = s.id (la jointure le fait).
Le chemin n'accorde jamais un droit sans la vérification s.owner_id = auth.uid().

5. POLICIES POUR product-covers

-- Remplacer seulement la policy large confirmée par la baseline.
DROP POLICY IF EXISTS "Authenticated users can upload product covers 143q6gq_0"
  ON storage.objects;
DROP POLICY IF EXISTS product_covers_owner_insert ON storage.objects;
CREATE POLICY product_covers_owner_insert
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-covers'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
      AND p.status = 'published'
      AND s.status = 'active'
      AND cardinality(storage.foldername(name)) = 2
      AND (
        (storage.foldername(name))[1] = 'products'
        OR (storage.foldername(name))[1] = s.id::text
      )
  )
);

DROP POLICY IF EXISTS product_covers_owner_delete ON storage.objects;
CREATE POLICY product_covers_owner_delete
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'product-covers'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
      AND cardinality(storage.foldername(name)) = 2
      AND (
        (storage.foldername(name))[1] = 'products'
        OR (storage.foldername(name))[1] = s.id::text
      )
  )
);

-- Aucun SELECT Storage n'est créé pour product-covers : aucun listing public.
-- Les URL GET restent publiques et ne sont pas protégées par ces policies.
-- Aucun UPDATE n'est prévu tant que les uploads utilisent upsert:false.

6. POLICIES POUR product-covers-draft

DROP POLICY IF EXISTS product_covers_draft_owner_insert ON storage.objects;
CREATE POLICY product_covers_draft_owner_insert
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-covers-draft'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
      AND cardinality(storage.foldername(name)) = 2
      AND (
        (storage.foldername(name))[1] = 'products'
        OR (storage.foldername(name))[1] = s.id::text
      )
  )
);

DROP POLICY IF EXISTS product_covers_draft_owner_select ON storage.objects;
CREATE POLICY product_covers_draft_owner_select
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'product-covers-draft'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
      AND cardinality(storage.foldername(name)) = 2
      AND (
        (storage.foldername(name))[1] = 'products'
        OR (storage.foldername(name))[1] = s.id::text
      )
  )
);

DROP POLICY IF EXISTS product_covers_draft_owner_delete ON storage.objects;
CREATE POLICY product_covers_draft_owner_delete
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'product-covers-draft'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
      AND cardinality(storage.foldername(name)) = 2
      AND (
        (storage.foldername(name))[1] = 'products'
        OR (storage.foldername(name))[1] = s.id::text
      )
  )
);

-- Le SELECT ci-dessus permet la preview signée au propriétaire et peut également
-- autoriser son listing. Aucun droit n'est accordé à anon. Restreindre les
-- opérations par helper Storage seulement après validation du comportement local.

7. POLICIES POUR product-files

-- INSERT et DELETE séparés. Pas de SELECT Storage côté client : la future Edge
-- Function utilisera un client serveur et vérifiera l'achat avant URL signée.
DROP POLICY IF EXISTS product_files_owner_storage_insert ON storage.objects;
CREATE POLICY product_files_owner_storage_insert
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-files'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
      AND cardinality(storage.foldername(name)) = 2
      AND (
        (storage.foldername(name))[1] = 'products'
        OR (storage.foldername(name))[1] = s.id::text
      )
  )
);

DROP POLICY IF EXISTS product_files_owner_storage_delete ON storage.objects;
CREATE POLICY product_files_owner_storage_delete
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'product-files'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
      AND cardinality(storage.foldername(name)) = 2
      AND (
        (storage.foldername(name))[1] = 'products'
        OR (storage.foldername(name))[1] = s.id::text
      )
  )
);

8. POLICIES POUR avatars

-- Le chemin cible exige {auth.uid()}/{uuid}.{jpg|png|webp}; les deux écrans
-- frontend doivent être adaptés avant d'activer cette validation stricte.
DROP POLICY IF EXISTS avatars_owner_insert ON storage.objects;
CREATE POLICY avatars_owner_insert
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND cardinality(storage.foldername(name)) = 1
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  AND storage.filename(name) ~*
    '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
);

DROP POLICY IF EXISTS avatars_owner_delete ON storage.objects;
CREATE POLICY avatars_owner_delete
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars'
  AND cardinality(storage.foldername(name)) = 1
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

-- Seulement si le frontend garde upsert:true : SELECT propriétaire et UPDATE
-- requièrent tous deux le même bucket/préfixe. L'UPDATE doit avoir USING ET
-- WITH CHECK; ne pas relâcher les clauses vers le bucket entier.
DROP POLICY IF EXISTS avatars_owner_select ON storage.objects;
CREATE POLICY avatars_owner_select
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND cardinality(storage.foldername(name)) = 1
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS avatars_owner_update ON storage.objects;
CREATE POLICY avatars_owner_update
ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'avatars'
  AND cardinality(storage.foldername(name)) = 1
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
)
WITH CHECK (
  bucket_id = 'avatars'
  AND cardinality(storage.foldername(name)) = 1
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

Si le frontend passe à upsert:false et génère un UUID à chaque upload, ne pas
créer les policies avatars_owner_select / avatars_owner_update.

9. COMPATIBILITÉ product_files.file_path → storage_path

Ce canevas est conditionnel au préflight qui confirme les deux colonnes text.
Il garde file_path, ne renomme/supprime aucune colonne, et synchronise les clients
anciens et nouveaux. Installer le trigger avant le backfill pour ne pas perdre
les écritures concurrentes.

ALTER TABLE public.product_files
  ADD COLUMN IF NOT EXISTS storage_path text;

CREATE OR REPLACE FUNCTION public.sync_product_file_paths()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.storage_path IS NULL THEN
      NEW.storage_path := NEW.file_path;
    ELSIF NEW.file_path IS NULL THEN
      NEW.file_path := NEW.storage_path;
    ELSIF NEW.file_path IS DISTINCT FROM NEW.storage_path THEN
      RAISE EXCEPTION 'Conflicting product file paths';
    END IF;
  ELSE
    IF NEW.storage_path IS DISTINCT FROM OLD.storage_path
       AND NEW.file_path IS NOT DISTINCT FROM OLD.file_path THEN
      NEW.file_path := NEW.storage_path;
    ELSIF NEW.file_path IS DISTINCT FROM OLD.file_path
       AND NEW.storage_path IS NOT DISTINCT FROM OLD.storage_path THEN
      NEW.storage_path := NEW.file_path;
    ELSIF NEW.file_path IS DISTINCT FROM NEW.storage_path THEN
      RAISE EXCEPTION 'Conflicting product file paths';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS sync_product_file_paths ON public.product_files;
CREATE TRIGGER sync_product_file_paths
BEFORE INSERT OR UPDATE OF file_path, storage_path
ON public.product_files
FOR EACH ROW EXECUTE FUNCTION public.sync_product_file_paths();

UPDATE public.product_files
SET storage_path = file_path
WHERE storage_path IS NULL;

-- Avant NOT NULL/UNIQUE : vérifier zéro NULL, zéro divergence, zéro doublon;
-- confirmer file_path et storage_path text, les grants et la contrainte actuelle.
-- ALTER TABLE public.product_files ALTER COLUMN storage_path SET NOT NULL;
-- Une contrainte unique n'est ajoutée que si les données et le contrat le demandent.
-- Ne pas supprimer file_path dans cette migration.

10. NON INCLUS

- Pas de policy FOR ALL permissive.
- Pas de policy SELECT Storage pour le bucket public product-covers.
- Pas de fonction de livraison numérique : les achats invités et certains détails
  de paiement doivent être décidés avant son implémentation.
- Pas de fonction de promotion ou de suppression de compte : état durable, droits
  service-role, rétention, reprise et conséquences du trigger Auth restent à valider.
- Pas de changement appliqué en production ni dans un ancien fichier de migration.
*/
