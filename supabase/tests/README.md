# Tests Supabase locaux

Ces tests ne ciblent que la stack locale et utilisent exclusivement des données
fictives. Ne passez pas `--remote` à Supabase CLI.

Le test SSR ciblé du rendu de création produit se lance avec
`npm run test:products-new-render`.
Les contrôles UI/service de la limite et de la compression des images se lancent
avec `npm run test:product-images`.

1. Démarrer la stack: `npx supabase start`
2. Vérifier les deux projets TypeScript et ESLint: `npm run typecheck` et
   `npm run lint`.
3. Tester le schéma produits, les CHECK de stock/type/dimensions, l'isolation du
   marchand B, la vue publique agrégée et l'absence de lecture anonyme des
   commandes:
   `docker exec -i supabase_db_Dashboard-Nexa psql -U postgres -d postgres -v ON_ERROR_STOP=1 -P pager=off < supabase/tests/product_schema_4e.sql`
   `docker exec -i supabase_db_Dashboard-Nexa psql -U postgres -d postgres -v ON_ERROR_STOP=1 -P pager=off < supabase/tests/product_image_limit.sql`
4. Tester les comptes/Auth et les opérations SELECT/INSERT/UPDATE/DELETE des
   propriétaires, d'un autre marchand et de l'anonyme sur les quatre buckets,
   ainsi que les chemins, limites de taille et MIME via l'API Storage locale:
   `node supabase/tests/storage_api.mjs`
5. Tester la matrice SQL CRUD, les contraintes, les quatre rôles et les cas
   `owner_id IS NULL` / boutique inactive:
   `docker exec -i supabase_db_Dashboard-Nexa psql -U postgres -d postgres -v ON_ERROR_STOP=1 -P pager=off < supabase/tests/public_rls_matrix.sql`
6. Tester les assertions réduites sur visibilité et TRUNCATE:
   `docker exec -i supabase_db_Dashboard-Nexa psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/tests/local_migration_test.sql`
7. Tester l'inscription avec code de confirmation Inbucket, récupération de mot de passe,
   rotation du refresh token et MFA TOTP local:
   `node supabase/tests/auth_local.mjs`
8. Vérifier les grants SECURITY DEFINER, vendor_orders et ai_usage:
   `docker exec -i supabase_db_Dashboard-Nexa psql -U postgres -d postgres -v ON_ERROR_STOP=1 -P pager=off < supabase/tests/security_hardening_4d.sql`
   `node supabase/tests/security_hardening_4d.mjs`

Les tests créent uniquement des comptes, produits et objets fictifs dans la
stack locale. Les comptes API des tests Storage sont créés par l'API admin
locale avec confirmation explicite, car l'Auth locale exige maintenant la
confirmation des inscriptions normales. `auth_local.mjs` exerce cette
confirmation par code reçu dans Inbucket. Dans la CLI 3.4.0, `npx supabase db
reset` cible la base locale par défaut et efface les données de test avant de
recharger les fixtures de `seed.sql`; les commandes distantes nécessitent
explicitement `--remote`.
Les scripts SQL transactionnels se terminent par un rollback.
