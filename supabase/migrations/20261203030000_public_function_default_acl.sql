-- But: retirer aussi le EXECUTE implicite PUBLIC des futures fonctions publiques.
-- Risque: une fonction appelée par le client sans GRANT ciblé sera inaccessible.
-- Impact: les nouvelles fonctions publiques créées par postgres n'exposent plus EXECUTE par défaut.

ALTER DEFAULT PRIVILEGES FOR ROLE postgres
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
