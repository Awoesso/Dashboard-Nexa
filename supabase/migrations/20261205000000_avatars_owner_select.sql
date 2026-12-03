-- But : permettre à Storage de supprimer l'ancien avatar, opération qui exige SELECT.
-- Risque : la lecture reste limitée au dossier de l'utilisateur.
-- Impact : aucun sur le frontend.

DROP POLICY IF EXISTS avatars_owner_select ON storage.objects;
CREATE POLICY avatars_owner_select ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);
