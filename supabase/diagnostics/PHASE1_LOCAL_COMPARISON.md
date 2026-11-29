# PHASE 1 — comparaison locale VendorShell

## Portée et méthode

L’accès au dépôt `/workspaces/Dashboard-Nexa` et aux fichiers SQL locaux a été confirmé. Les migrations ciblées ont été lues, ainsi que le schéma local [baseline_prod_schema.sql](../baseline_prod_schema.sql), la migration [20261022_store_settings.sql](../migrations/20261022_store_settings.sql) référencée par l’onboarding, et les services frontend cités ci-dessous.

Aucune connexion à Supabase n’a été effectuée. Aucun déploiement, aucune commande Git destructive et aucune modification de migration ou du frontend n’ont été réalisés. Le worktree contenait déjà des modifications avant l’analyse ; elles ont été préservées. Seul ce rapport est modifié.

Les constats du diagnostic Supabase distant ont été fournis pour cette consolidation. Ils sont rapportés comme tels, sans vérification directe sur Supabase. La présence d’une migration locale ne prouve pas qu’elle a été appliquée sur la base distante.

## Faits vérifiés

### Migrations et SQL

- [20261011_multivendor_notifications.sql](../migrations/20261011_multivendor_notifications.sql) vérifie certaines tables/colonnes prérequises, crée `stores` et `store_orders`, ajoute `store_id` aux produits et lignes de commande, et définit les policies RLS pour ces objets, les commandes, les notifications et les abonnements push. Elle ajoute aussi des fonctions/triggers de notifications et de synchronisation des statuts, ainsi que les vues `vendor_orders` et `public_product_sales`. Cette migration ne définit pas `create_multivendor_order`.
- [20261023_auth_onboarding_and_account_retention.sql](../migrations/20261023_auth_onboarding_and_account_retention.sql) permet un `owner_id` nul sur les boutiques et une suppression de compte qui archive la boutique, crée/alimente les profils et boutiques à l’inscription, installe une protection MFA restrictive et limite la visibilité des produits publiés aux boutiques actives (avec accès propriétaire).
- [20261114_product_edit_inventory.sql](../migrations/20261114_product_edit_inventory.sql) ajoute les attributs de stock/type, les mouvements de stock et leur traitement lors de transitions d’état de sous-commandes. Elle configure aussi le bucket public `product-covers` et des policies sur `product_images` et `storage.objects`.
- [20261120_product_details_persistence.sql](../migrations/20261120_product_details_persistence.sql) ajoute les attributs détaillés des produits, la table `product_files`, ses policies d’accès et le bucket privé `product-files`. Les restrictions de stockage associent les objets au propriétaire du produit.
- [20261122_resend_order_notifications.sql](../migrations/20261122_resend_order_notifications.sql) installe un trigger d’envoi email pour les notifications de type commande/paiement via `send-notification-email`, à condition que les secrets Vault et la clé publishable attendus soient présents. Les échecs de mise en file sont signalés par un avertissement SQL.
- Le dump local définit `public.create_multivendor_order` en `SECURITY DEFINER`, avec un `search_path` vide et des validations du panier, des produits publiés, des boutiques actives, des prix et des quantités. Le dump accorde `EXECUTE` à `anon`, `authenticated` et `service_role`.

### Références frontend observées

- [productsService.ts](../../src/services/productsService.ts) lit et écrit `products`, vérifie l’appartenance à `stores`, et persiste les fichiers/images dans `product_files` et `product_images`. Il utilise notamment les champs `brand`, `sku`, dimensions, `options`, `product_type`, `track_inventory` et `stock_quantity`.
- [storeService.ts](../../src/services/storeService.ts) lit, crée et met à jour `stores`.
- [marketplace.service.ts](../../src/Pages/marketplace/marketplace.service.ts) lit les produits et leurs images, ordonne les images par `sort_order` et obtient les URL depuis le bucket `product-covers`.
- [orders.service.ts](../../src/services/orders.service.ts) lit `vendor_orders`, lit les `order_items` et met à jour seulement `store_orders.order_status`.
- La recherche de `create_multivendor_order` et des appels `.rpc(...)` dans `src/` n’a trouvé aucun appel frontend direct à cette fonction.

## Divergences locales constatées

Ces constats comparent le dump local aux migrations et au frontend ; ils ne décrivent pas la base distante.

1. **Schéma de `store_orders` non concordant.** Le dump local déclare `subtotal` et `currency`, mais pas `payment_status`. La migration 20261011 déclare `payment_status`, mais pas `subtotal` ni `currency`. Or le `create_multivendor_order` du dump insère `subtotal` et `currency`, tandis que les fonctions/vues de la migration 20261011 utilisent `payment_status`. Cette combinaison n’est pas cohérente en l’état.
2. **Forme de `vendor_orders` différente.** Le frontend attend les alias `store_order_id`, `store_total`, `store_currency` et `store_order_created_at`, présents dans la vue du dump local. La vue créée par 20261011 expose plutôt `id`, `total_amount`, `currency` et `created_at`, et dépend de `store_orders.payment_status`. Les colonnes de la vue ne correspondent donc pas au contrat consommé par le frontend.
3. **`product_files` conserve un ancien contrat dans le dump.** Le dump déclare `file_path text NOT NULL`; la migration 20261120 ajoute `storage_path` si absent mais ne remplit pas ce nouveau champ à partir de `file_path` et ne rend pas `file_path` optionnel. Le frontend insère `storage_path`, sans fournir `file_path`.
4. **Policies images présentes dans le dump et non supprimées par le nom utilisé dans 20261114.** Le dump contient `product_images_public_read` avec `USING (true)`. La migration supprime `product_images_public_select`, puis crée cette dernière policy avec une condition de publication/boutique active ; elle ne supprime pas `product_images_public_read`. Si les deux policies sont présentes, l’ancienne policy permissive peut continuer d’autoriser la lecture publique de toutes les lignes d’images.
5. **Autorisations historiques d’UPDATE.** Le dump accorde `UPDATE` sur `product_images` et `product_files` à `authenticated` et définit des policies propriétaire `UPDATE`. Les migrations 20261114/20261120 n’enlèvent pas explicitement ces droits et policies historiques. En particulier, le `REVOKE` de 20261120 ne révoque que `PUBLIC` et `anon`, pas `authenticated`. Le résultat dépend donc de l’état préexistant des grants/policies.
6. **Objets déjà présents dans le dump.** Le dump contient déjà `stores`, `store_orders` et `vendor_orders`, alors que 20261011 utilise `CREATE TABLE` pour les deux tables et `CREATE VIEW` pour la vue, sans `IF NOT EXISTS`/remplacement à ces endroits. L’ordre réel d’application et l’état initial doivent être connus avant de conclure que cette migration peut être rejouée sur une base correspondant au dump.

## Comparaison avec le diagnostic Supabase distant

**Source distante :** résultats fournis dans la demande de consolidation. Ils n’ont pas été vérifiés par connexion à Supabase. « Fait local » désigne le contenu effectivement lu dans le dump, les migrations ou le frontend. Les migrations locales sont décrites comme du code présent dans le dépôt, pas comme des migrations dont l’application distante serait établie.

### `product_files`

- **Fait distant fourni :** la table a `file_path`, aucun `storage_path` n’a été relevé ; le bucket `product-files` est privé ; aucune policy Storage personnalisée n’a été relevée.
- **Fait local :** le dump expose `file_path NOT NULL`; 20261120 ajoute `storage_path` sans recopier les chemins existants et définit des policies Storage de propriétaire ; le frontend lit et écrit `storage_path`.
- **Divergence :** l’absence distante rapportée de `storage_path` est incompatible avec le contrat actuellement utilisé par le frontend et avec l’état attendu par la migration 20261120. L’absence de policies dans l’inventaire distant diffère des policies définies dans la migration, mais ne prouve pas à elle seule qu’elles sont absentes de la base (portée de l’inventaire et application inconnues). Le caractère privé du bucket est cohérent avec le code de migration.
- **Conséquence possible :** les requêtes frontend qui sélectionnent ou insèrent `storage_path` échoueraient si la colonne manque. Sans les policies Storage attendues, la lecture, l’ajout ou la suppression des objets peut échouer ou dépendre d’autres policies non rapportées. Les anciens fichiers ne sont pas automatiquement accessibles via `storage_path`.
- **À vérifier :** colonnes et contraintes réelles, politiques complètes de `storage.objects` pour ce bucket, chemins et lignes existants, et migrations réellement appliquées.

### `product_images`

- **Faits distants fournis :** `product_images_public_read USING (true)` existe, RLS est activé et aucun index sur `product_id` n’a été relevé.
- **Faits locaux :** le dump contient la même policy permissive et active RLS. 20261114 crée une policy `product_images_public_select` conditionnée à la publication et à l’état actif de la boutique, mais supprime ce nom-là plutôt que `product_images_public_read`. Aucun index sur `product_images.product_id` n’a été trouvé dans le dump ni ajouté par cette migration.
- **Divergences :** aucun écart n’est constaté sur la policy permissive ni sur l’absence d’index par rapport aux fichiers locaux examinés. Si la policy permissive et la policy conditionnelle coexistent à distance, la policy permissive peut laisser lire toutes les lignes ; les policies permissives s’additionnent. L’application de la policy conditionnelle n’est pas établie.
- **Conséquence possible :** des images associées à des produits non publiés ou à des boutiques inactives pourraient rester lisibles publiquement. L’absence d’index peut ralentir les recherches par produit et les vérifications RLS à mesure que la table grandit.
- **À vérifier :** liste et expressions effectives de toutes les policies, privilèges de table, statut d’application de 20261114, index effectifs et volume/charge observés.

### `stores` et `products`

- **Faits distants fournis :** RLS est activé sur les deux tables ; les privilèges `anon` incluent SELECT, INSERT, UPDATE, DELETE et TRUNCATE ; `stores_scope_guard` n’a pas été relevée ; la policy restrictive `products_select_scope_guard` existe.
- **Faits locaux :** le dump active RLS, accorde `ALL` sur `stores` et `products` à `anon`, et contient `products_select_scope_guard`, mais pas `stores_scope_guard`. La migration 20261011 définit `stores_scope_guard` et accorde à `anon` seulement SELECT sur `products`, sans grant sur `stores`; elle contient aussi une policy restrictive pour `products`. Le dump confirme donc les privilèges anon rapportés et l’absence de la policy stores, mais diverge du jeu de grants/policies écrit dans la migration.
- **Divergence :** les privilèges distants rapportés sont plus larges que ceux déclarés par 20261011. La policy `stores_scope_guard` attendue dans cette migration n’a pas été relevée à distance. Le nom de la policy restrictive sur `products` concorde, mais sa définition distante complète n’est pas fournie et son équivalence sémantique n’est pas vérifiée.
- **Conséquence possible :** RLS et privilèges SQL agissent ensemble ; les grants anon larges ne suffisent pas seuls à conclure que des écritures anonymes réussissent, mais elles rendent les policies effectives déterminantes. L’absence de `stores_scope_guard` peut signifier qu’une protection restrictive définie par la migration manque, sans établir quelles policies permissives ou autres gardes sont effectivement présentes.
- **À vérifier :** inventaire complet des grants et policies avec leurs expressions et rôles, définition exacte des guards, et test d’accès en lecture/écriture avec le rôle `anon`. Ne pas déduire que 20261011 a été appliquée ou omise à partir de ces seuls noms.

### `create_multivendor_order`

- **Faits distants fournis :** la fonction existe, est `SECURITY DEFINER`, a un `search_path` vide et `EXECUTE` est accordé à `anon`, `authenticated` et `service_role`.
- **Faits locaux :** le dump décrit les mêmes attributs et grants, et documente des validations de panier/produit. La recherche dans le frontend local n’a trouvé aucun appel RPC direct à cette fonction.
- **Divergences :** aucune divergence n’est constatée pour les attributs rapportés. La définition distante complète (signature, corps, validations) n’est pas fournie ; l’identité complète avec la fonction locale n’est donc pas vérifiée. L’absence d’appel direct dans le frontend ne permet pas de conclure qu’aucun autre client ou backend ne l’appelle.
- **Conséquence possible :** l’accès anon peut être intentionnel pour un parcours de commande invité. La fonction s’exécute avec les privilèges de son propriétaire ; les validations et effets réellement présents dans le corps distant sont donc déterminants.
- **À vérifier :** signature, propriétaire, corps, grants effectifs, contrôles d’entrée et usages backend/clients. Confirmer que l’accès anon est voulu et contrôlé.

### Buckets `product-covers`, `product-covers-draft` et `avatars`

- **Faits distants fournis :** `product-covers` est public, sans limite personnalisée ni liste MIME personnalisée relevée ; une policy Storage INSERT authentifiée limitée à ce bucket existe. `product-covers-draft` et `avatars` sont absents du diagnostic fourni.
- **Faits locaux :** 20261114 configure `product-covers` public avec une limite de 5 Mio et une liste MIME autorisée, et définit une policy INSERT authentifiée qui vérifie aussi la propriété du produit via le chemin de stockage, ainsi que des policies de suppression et des guards restrictives. Le frontend utilise `product-covers` pour obtenir les URL publiques d’images.
- **Divergence :** l’absence distante de limites/MIME personnalisés rapportés diffère de la configuration déclarée par 20261114. Le résumé distant de la policy INSERT ne donne pas sa condition complète ; il n’est pas possible de savoir si elle contrôle aussi le propriétaire du produit ou seulement le bucket. Les buckets de brouillon et avatars ne sont pas documentés dans le diagnostic ; cela ne prouve pas qu’ils sont absents de Supabase.
- **Conséquence possible :** une configuration sans limite/MIME réduit les restrictions d’upload attendues. Si la policy INSERT ne vérifie effectivement que le bucket, des utilisateurs authentifiés pourraient potentiellement téléverser hors de leur périmètre produit ; le résumé fourni ne permet pas de confirmer ce scénario. Un bucket public rend ses objets accessibles publiquement par URL.
- **À vérifier :** limites et MIME effectifs, liste complète et expressions des policies Storage INSERT/SELECT/UPDATE/DELETE, chemin/niveau de propriété attendu, et inventaire exhaustif des buckets `product-covers-draft` et `avatars`.

### Clé étrangère `products.store_id`

- **Fait distant fourni :** la colonne référence `stores(id)` par une clé étrangère marquée `NOT VALID`.
- **Faits locaux :** le dump contient `products_store_id_fkey` vers `stores(id)`, également `NOT VALID`, avec `ON DELETE SET NULL`. La migration 20261011 déclare une référence `ON DELETE RESTRICT` lorsqu’elle ajoute cette colonne.
- **Divergence :** le statut `NOT VALID` et la cible concordent entre diagnostic et dump. Le comportement `ON DELETE` distant n’a pas été fourni : il est impossible de le comparer au `SET NULL` du dump ou au `RESTRICT` déclaré dans la migration.
- **Conséquence possible :** `NOT VALID` signifie que les anciennes lignes ne sont pas toutes validées par cette contrainte, mais les nouvelles écritures et modifications concernées restent contrôlées. L’action distante à la suppression de boutique déterminera le comportement des produits associés.
- **À vérifier :** définition distante complète (notamment `ON DELETE`), validation des lignes existantes et éventuels produits orphelins avant toute validation de contrainte.

### `store_orders` et `vendor_orders`

- **Faits distants :** le diagnostic fourni ne contient pas les définitions complètes de `store_orders` ni de `vendor_orders`.
- **Faits locaux :** leurs définitions et contrats divergent déjà entre le dump, la migration 20261011 et les colonnes attendues par `orders.service.ts`, comme décrit dans les divergences locales ci-dessus.
- **Divergence distante :** aucune conclusion distante n’est possible sur les colonnes, contraintes, vue, filtres, privilèges ou sécurité effective de ces objets.
- **Conséquence possible :** les incompatibilités locales identifiées peuvent affecter les mises à jour de statut et l’affichage des commandes, mais leur présence sur la base distante n’est pas confirmée.
- **À vérifier :** DDL complet distant de `store_orders` et `vendor_orders`, colonnes exposées, définition de la vue, contraintes, RLS/grants et état de publication Realtime.

## Risques à confirmer

- Des insertions de fichiers numériques peuvent échouer sur un schéma conservant `file_path NOT NULL`, puisque le frontend n’envoie que `storage_path`. Les anciens enregistrements peuvent aussi avoir un `storage_path` nul si aucune reprise de données n’a eu lieu.
- Une policy `product_images_public_read USING (true)` encore présente neutraliserait, pour la lecture, l’intention de la policy plus restrictive créée en 20261114 (les policies permissives s’additionnent).
- Les droits `UPDATE` historiques peuvent demeurer après ces migrations, malgré les nouvelles listes de grants plus étroites. Il faut établir le jeu effectif de policies et privilèges avant de conclure sur l’accès final.
- Les incohérences de `store_orders` et `vendor_orders` peuvent empêcher l’application d’une migration, l’exécution de la fonction de commande ou la lecture des commandes par le frontend, selon l’état réellement déployé.
- Le dump autorise les appels anon à `create_multivendor_order`. La fonction comporte des validations, mais l’intention d’accepter les commandes non authentifiées et les contrôles opérationnels associés (p. ex. anti-abus) restent à confirmer.

## Informations manquantes

- L’horodatage, l’environnement et la méthode d’extraction du diagnostic distant fourni.
- La date, l’environnement et la provenance exacte de `baseline_prod_schema.sql`, ainsi que la confirmation qu’il correspond à la base ciblée.
- La liste des migrations effectivement appliquées et leur ordre sur cette base.
- Les définitions distantes complètes de `store_orders` et `vendor_orders`, ainsi que celles de `product_files`, `create_multivendor_order`, des triggers, policies RLS et grants effectifs.
- L’existence et l’état des anciennes données `product_files.file_path`, le bucket et les objets storage associés.
- La confirmation que l’absence d’appel frontend à `create_multivendor_order` est attendue (un éventuel parcours backend/edge n’est pas établi par cette recherche frontend).

## Recommandations

1. Compléter les résultats distants avec leur horodatage, l’environnement concerné et les DDL complets manquants ; comparer chaque table, fonction, policy, trigger et grant aux constats locaux ci-dessus.
2. Avant tout déploiement ou rejeu, établir l’ordre réellement appliqué et vérifier l’existence des tables/vues pour résoudre les conflits potentiels avec 20261011.
3. Comparer les contrats de `store_orders` et `vendor_orders` avec les attentes de `create_multivendor_order` et de `orders.service.ts`.
4. Vérifier la reprise de `product_files.file_path` vers `storage_path`, le caractère obligatoire de l’ancien champ et les policies/grants historiques avant de confirmer l’aptitude du frontend à insérer et lire les fichiers.
5. Vérifier si `product_images_public_read` et les privilèges `UPDATE` existent encore sur la base cible ; valider les politiques effectives avec des rôles anon et authenticated, sans déduire leur état distant de ce dump.
6. Ne pas déduire qu’une migration a été appliquée à partir de son seul contenu local ; confirmer l’historique d’application distant et la provenance du dump avant de conclure sur l’état de la base.
