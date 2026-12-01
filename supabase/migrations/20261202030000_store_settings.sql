-- But: ajouter les réglages réellement lus par StoreEditor.
-- Risque: duplication conceptuelle avec country/secondary_color.
-- Impact frontend: template, couleurs, code pays et indicatif deviennent persistés.

ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS template text NOT NULL DEFAULT 'general',
  ADD COLUMN IF NOT EXISTS primary_color text,
  ADD COLUMN IF NOT EXISTS accent_color text,
  ADD COLUMN IF NOT EXISTS country_code text,
  ADD COLUMN IF NOT EXISTS dial_code text;

UPDATE public.store_settings
SET
  primary_color=COALESCE(primary_color,'#1f2937'),
  accent_color=COALESCE(accent_color,secondary_color,'#e0a458'),
  country_code=COALESCE(country_code,country),
  dial_code=COALESCE(dial_code,'+228');
