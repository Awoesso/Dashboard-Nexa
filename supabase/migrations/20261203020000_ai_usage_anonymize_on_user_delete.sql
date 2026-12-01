-- But: préserver ai_usage en anonymisant user_id à la suppression du compte.
-- Risque: les événements restent associés à la boutique et peuvent rester identifiables indirectement.
-- Impact: une suppression Auth ne bloque plus sur ai_usage; l'accès propriétaire reste limité.

ALTER TABLE public.ai_usage
  ALTER COLUMN user_id DROP NOT NULL;

ALTER TABLE public.ai_usage
  DROP CONSTRAINT IF EXISTS ai_usage_user_id_fkey;

ALTER TABLE public.ai_usage
  ADD CONSTRAINT ai_usage_user_id_fkey
  FOREIGN KEY (user_id)
  REFERENCES auth.users(id)
  ON DELETE SET NULL;
