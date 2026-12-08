-- But : mémoriser le pays ISO choisi pour le numéro de téléphone du profil.
-- Risque : faible; la nouvelle colonne nullable ne modifie pas les numéros existants.
-- Impact : les formulaires de profil enregistrent séparément le pays et le numéro;
--          aucune devise de boutique ou de plateforme n'est modifiée.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone_country_code text;

COMMENT ON COLUMN public.profiles.phone_country_code IS
  'ISO 3166-1 alpha-2 country/region selected for the profile phone number.';
