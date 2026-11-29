# Audit de référence de la production Supabase

Date de l'inspection : 2026-11-23 (UTC)  
Projet vérifié : `khtndvcjfovnazdiykew` (`Dashboard(Multivebor)NExa`, production)  
Mode : catalogues PostgreSQL et CLI Supabase en lecture seule. Aucune ligne applicative n'a été lue.

## 1. État général

- Racine Git vérifiée : `/workspaces/Dashboard-Nexa`, branche `main`. Le worktree contenait déjà des modifications non validées ; elles n'ont pas été réinitialisées ni remplacées.
- Supabase CLI accessible par `npx supabase`. La version courante observée est 3.3.0 ; un premier contrôle dans cette session a affiché 3.2.0 avant que `npx` ne résolve/installe 3.3.0. Vérifier la version explicitement épinglée avant une procédure reproductible.
- La liste de projets confirme le Project Ref demandé et son statut `ACTIVE_HEALTHY`. Le projet lié correspond bien à ce Ref.
- Connexion distante vérifiée par une requête catalog-only (`current_database()`, version serveur 17.6). `supabase migration list --linked` cible la production.
- Docker 29.9.2 est installé et son daemon répond. La stack Supabase locale n'est pas démarrée : `supabase status` n'a trouvé aucun conteneur `supabase_db_Dashboard-Nexa`. Aucun démarrage ni reset local n'a été effectué.
- Les huit migrations locales apparaissent sans version distante dans le ledger CLI. La table applicative `supabase_migrations.schema_migrations` n'a pas été trouvée lors des vérifications précédentes. Cela ne permet pas de conclure que leurs objets sont absents.
- Le dump de schéma n'a pas été généré : sa commande peut demander le mot de passe PostgreSQL. Il doit être exécuté manuellement dans le terminal VS Code, sans transmettre le mot de passe dans le chat.

## 2. Tables, vues, fonctions et contraintes importantes

### Objets applicatifs observés

Tables du schéma `public` avec RLS activé : `ai_usage`, `notifications`, `order_items`, `orders`, `plans`, `product_files`, `product_images`, `products`, `profiles`, `push_subscriptions`, `store_orders`, `store_settings`, `store_template_assignments`, `store_templates`, `stores`, `subscription_events`, `subscriptions`. Aucune de ces tables n'avait `FORCE ROW LEVEL SECURITY` activé.

La vue `public.vendor_orders` existe et porte l'option `security_invoker=true`. Ses colonnes comprennent les alias attendus par le service React (`store_order_id`, `store_total`, `store_currency`, `store_order_created_at`, etc.). `public.public_product_sales` est absente.

Fonctions applicatives importantes observées :

- RPC `create_multivendor_order(p_customer_name, p_customer_phone, p_shipping_address, p_items, p_city, p_notes)`, `SECURITY DEFINER`, `search_path` vide.
- `owns_store`, `has_store_feature`, `authenticated_mfa_requirement_met`, `initialize_auth_user` et `archive_store_before_auth_user_delete`, également avec `search_path` vide.
- `create_order_notification`, `create_order_status_notification`, `create_payment_notification`, `handle_new_user` et `update_updated_at` sont `SECURITY DEFINER` avec `search_path=public`. Les droits de création d'objets dans `public` des rôles client vérifiés sont restreints ; durcir à terme ces fonctions en qualifiant les noms et en fixant un chemin sûr reste recommandé.

Contraintes notables : unicité de `stores.slug`, `products.slug`, `orders.order_number`, et de `(order_id, store_id)` dans `store_orders`; vérification des statuts produits et quantités positives. Plusieurs clés étrangères de commandes, produits et notifications sont marquées `NOT VALID`. Les données préexistantes n'ont pas été contrôlées pour ces contraintes.

### Différences de schéma importantes

| Objet | Forme observée en production | Écart local / conséquence |
|---|---|---|
| `store_settings` | Contient notamment `currency`, `country`, `language`, `timezone`, `banner_url`, `primary_color`, `secondary_color`, `font_family`, `social_links`, `delivery_settings`, `payment_settings`. | Plusieurs champs attendus par l'éditeur local diffèrent ou manquent. |
| `products` | Contient notamment `price`, `currency`, `status`, `compare_price`, `store_id`. | Champs d'inventaire et de détails prévus localement absents, dont `product_type`, `track_inventory`, `stock_quantity` et certains champs détaillés. |
| `product_files` | `file_path`, `file_name`, `file_size`, `mime_type`. | Le code/migration locale attend `storage_path` ; aucun renommage/backfill n'a été confirmé. |
| `store_orders` | `id`, `order_id`, `store_id`, `subtotal`, `currency`, `order_status`, timestamps. | Différent des formes de la migration multivendeur locale. |
| `vendor_orders` | Vue existante, `security_invoker=true`, alias compatibles avec le service React actuel. | La définition locale de la migration 20261011 n'expose pas le même contrat. |
| `notifications` | Comprend `recipient_id` et `dedupe_key`. | Les triggers d'ordre et de paiement actuels ne renseignent pas le destinataire vendeur ; la migration Resend locale ignore les lignes où `recipient_id` est nul. |

Les principales contraintes observées incluent des FK avec `ON DELETE CASCADE`, `SET NULL` ou `RESTRICT`. Une partie est `NOT VALID`, ce qui rend nécessaire une vérification des lignes historiques avant toute validation ou migration.

## 3. Inventaire des triggers

### Triggers applicatifs

| Table | Trigger | Fonction |
|---|---|---|
| `auth.users` | `on_auth_user_created` | `handle_new_user` |
| `auth.users` | `on_auth_user_created_initialize_profile_store` | `initialize_auth_user` |
| `auth.users` | `archive_store_before_auth_user_delete` | `archive_store_before_auth_user_delete` |
| `orders` | `order_created_notification` | `create_order_notification` |
| `orders` | `order_status_notification` | `create_order_status_notification` |
| `orders` | `payment_status_notification` | `create_payment_notification` |
| `products` | `products_updated_at` | `update_updated_at` |
| `profiles` | `profiles_updated_at` | `update_updated_at` |
| `store_settings` | `guard_store_premium_settings_trigger` | `guard_store_premium_settings` |
| `store_template_assignments` | `guard_store_template_assignment_trigger` | `guard_store_template_assignment` |

Les triggers Auth `handle_new_user` et `initialize_auth_user` écrivent tous deux dans `profiles`. Le premier insère les noms ; le second utilise `ON CONFLICT DO NOTHING`, puis crée le magasin. L'ordre des triggers peut laisser `profiles.store_name` vide au lieu de la valeur construite par le second trigger. À vérifier et corriger sur staging.

Un event trigger applicatif `ensure_rls` (`ddl_command_end` → `rls_auto_enable`) est actif. Les autres event triggers observés concernent l'intégration Supabase/PostgREST et l'accès à des extensions.

Des triggers internes sont présents sur `storage.buckets` et `storage.objects` (protection des buckets/objets, transitions, timestamps et cycle de vie) ; ils sont gérés par Supabase et ne sont pas des triggers métier du dépôt.

## 4. Policies RLS et Storage

Récupération des policies via `pg_policies` : toutes les policies accessibles ont été inventoriées par nom, cible, rôle et commande. Le script joint indique aussi si une condition `USING` ou `WITH CHECK` existe, sans imprimer le texte SQL qui pourrait contenir des valeurs littérales.

Policies applicatives observées :

- `ai_usage`: `ai_usage_owner_read`.
- `notifications`: `mfa_assurance_guard`, `notifications_recipient_read`, `notifications_recipient_update`.
- `order_items`: `mfa_assurance_guard`, `order_items_customer_read`, `order_items_vendor_read`.
- `orders`: `mfa_assurance_guard`, `orders_customer_read`, `orders_vendor_read`.
- `plans`: `plans_read_active`.
- `product_files`: `mfa_assurance_guard`, `product_files_owner_delete`, `product_files_owner_insert`, `product_files_owner_read`, `product_files_owner_update`.
- `product_images`: `mfa_assurance_guard`, `product_images_owner_delete`, `product_images_owner_insert`, `product_images_owner_update`, `product_images_public_read`.
- `products`: `mfa_assurance_guard`, `products_public_read`, `products_select_scope_guard`, `products_vendor_delete`, `products_vendor_insert`, `products_vendor_update`.
- `profiles`: `mfa_assurance_guard`, `profiles_owner_scope_guard`, `profiles_owner_select`, `profiles_owner_update`, `profiles_select_own`, `profiles_update_own`.
- `push_subscriptions`: `mfa_assurance_guard`, `Users can create own push subscriptions`, `Users can delete own push subscriptions`, `Users can read own push subscriptions`, `Users can update own push subscriptions`.
- `store_orders`: `mfa_assurance_guard`, `store_orders_vendor_read`, `store_orders_vendor_update`.
- `store_settings`: `mfa_assurance_guard`, `store_settings_owner_insert`, `store_settings_owner_read`, `store_settings_owner_update`.
- `store_template_assignments`: `template_assignment_owner_insert`, `template_assignment_owner_read`, `template_assignment_owner_update`.
- `store_templates`: `templates_read_published`.
- `stores`: `mfa_assurance_guard`, `stores_owner_insert`, `stores_owner_read`, `stores_owner_update`, `stores_public_read`.
- `subscriptions`: `subscriptions_owner_read`.
- `storage.objects`: `Authenticated users can upload product covers 143q6gq_0` (INSERT).
- `subscription_events`: RLS actif, aucune policy applicative retournée par `pg_policies`.

**Point de sécurité élevé :** `product_images_public_read` accorde la lecture au rôle `public` sans filtre (condition `true` observée). Avec le bucket public `product-covers`, les chemins d'images de produits non publiés peuvent être divulgués.

Dans `storage.objects`, une seule policy applicative a été trouvée : insertion par `authenticated` dans `product-covers`. Elle ne vérifie pas le propriétaire du produit ou le chemin. Aucune policy correspondante au bucket privé `product-files` n'a été trouvée.

## 5. Buckets Storage

| Bucket | Public | Limite de taille | Types MIME autorisés |
|---|---:|---:|---|
| `product-covers` | Oui | Non définie | Non définis |
| `product-files` | Non | Non définie | Non définis |

La lecture publique du premier bucket, l'absence de restriction MIME/taille et la policy d'upload non liée au propriétaire présentent un risque d'exposition et d'abus de stockage. Le bucket privé ne semble pas disposer des policies Storage nécessaires aux opérations client prévues.

## 6. Extensions installées

| Extension | Version |
|---|---:|
| `pg_net` | 0.20.4 |
| `pg_stat_statements` | 1.11 |
| `pgcrypto` | 1.3 |
| `plpgsql` | 1.0 |
| `supabase_vault` | 0.3.1 |
| `uuid-ossp` | 1.1 |

## 7. Edge Functions et secrets

Edge Functions actives retournées par `npx supabase functions list` :

| Fonction | Statut | `verify_jwt` |
|---|---|---:|
| `delete-account` | ACTIVE | `true` |

`send-notification-email` et `send-push` ne figurent pas dans la liste distante observée. La configuration locale de `send-notification-email` indique `verify_jwt=false`, mais cela ne prouve pas qu'elle est déployée.

Noms de secrets uniquement (aucune valeur) :

`RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_WEBHOOK_SECRET`, `SUPABASE_ANON_KEY`, `SUPABASE_DB_URL`, `SUPABASE_JWKS`, `SUPABASE_PUBLISHABLE_KEYS`, `SUPABASE_SECRET_KEYS`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `VAPID_PRIVATE_KEY`.

**Anomalie de sortie CLI :** `supabase secrets list` a retourné un champ `value` constitué de chaînes hexadécimales de type empreinte, en plus des noms. Leur nature n'a pas été vérifiée. Ces chaînes n'ont pas été copiées dans ce rapport, le script SQL ou un autre fichier. Par prudence, considérer la sortie brute de cette commande comme sensible. Aucun email réel n'a été envoyé.

## 8. Migrations locales et divergences

`supabase migration list --linked` cible bien la production, mais la colonne distante est vide pour les huit versions :

`20261006`, `20261010`, `20261011`, `20261022`, `20261023`, `20261114`, `20261120`, `20261122`.

Constats :

- `pg_net` est installé, mais les triggers push attendus des migrations 20261006/20261010 n'ont pas été retrouvés.
- Les tables multivendeurs existent, mais diffèrent des migrations locales ; la vue production `vendor_orders` est différente de la définition locale. `public_product_sales` n'existe pas.
- `store_settings` et `products` existent avec des structures différentes.
- Les fonctions/triggers d'onboarding de 20261023 existent en production.
- Les objets de stock et le schéma de fichiers/informations produit attendus par 20261114/20261120 ne correspondent pas à la production.
- Le trigger et la fonction SQL Resend de 20261122 sont absents.

Plusieurs objets concordent avec certains changements locaux, mais le ledger applicatif est absent et les formes divergent. Une application manuelle ou une autre lignée de migrations est plausible, sans preuve suffisante pour déclarer une version appliquée. Ne pas exécuter `db push`, `migration repair` ou `db reset` pour résoudre ce constat.

## 9. Recherche de secrets et limites de vérification

- Le dump `supabase/baseline_prod_schema.sql` n'existe pas encore ; sa recherche de secrets **n'a donc pas été effectuée** et il ne doit pas être publié/commité avant inspection.
- Un scan par motifs courants n'a trouvé aucune correspondance dans `supabase/migrations` et `supabase/config.toml`. Ce scan n'est pas une garantie exhaustive.
- Les fonctions Auth `handle_new_user` et `initialize_auth_user` ont été inspectées ; aucun secret codé en dur n'y a été observé. Les autres définitions SQL complètes n'ont pas toutes été extraites pour éviter d'afficher d'éventuelles valeurs sensibles.
- Les requêtes effectuées n'ont lu aucune ligne de commande, profil ou autre donnée personnelle.
- Le CLI ne permet pas ici de vérifier le plan de facturation ni le quota de projets actifs de l'organisation. La liste visible inclut le projet de production ; la disponibilité d'un projet distant de staging reste à vérifier dans le Dashboard (Billing/Organization).
- Le dump de schéma et l'accès direct au Dashboard de facturation restent des vérifications manuelles.

## 10. Risques et priorités

1. **Élevé — données média publiques :** chemins `product_images` sans filtre et bucket public ; uploads insuffisamment restreints.
2. **Élevé — dérive de schéma/migrations :** ledger vide et objets existants divergents ; un push aveugle peut échouer après des migrations précédentes ou provoquer une incompatibilité applicative.
3. **Élevé — fichiers numériques :** `file_path`/`storage_path` incompatibles et absence de policy du bucket privé.
4. **Élevé — Resend non opérationnel de bout en bout :** fonction et trigger absents ; les notifications actuelles ne fournissent pas le destinataire vendeur attendu par le trigger local.
5. **Élevé — stock et devise :** champs d'inventaire absents et RPC qui force XOF ; risque de survente et de totaux mal interprétés.
6. **Moyen — onboarding :** triggers Auth redondants pouvant laisser `profiles.store_name` vide.
7. **Moyen — suivi de contraintes :** plusieurs FK `NOT VALID`; les lignes historiques n'ont pas été contrôlées.
8. **Bloquant pour staging distant — quota inconnu :** le plan Supabase et le nombre de projets actifs permis ne sont pas accessibles depuis le CLI utilisé.

## 11. Recommandations pour la Mission 2

1. Exécuter manuellement le dump de schéma, sans dump de données :

   ```sh
   npx supabase db dump --linked -f supabase/baseline_prod_schema.sql
   ```

   Si le terminal demande le mot de passe PostgreSQL, le saisir uniquement dans le prompt local. Ne pas le transmettre par chat, variable committée ou fichier du dépôt.

2. Examiner le dump localement pour tokens, clés, en-têtes Bearer, mots de passe, URLs signées et valeurs de Vault/`pg_net`. Le dump est ignoré par Git jusqu'à cette vérification ; ne le publier qu'après inspection complète et validation explicite.
3. Vérifier dans le Dashboard Supabase le plan, les quotas et le nombre de projets actifs avant de créer le staging distant.
4. Utiliser un projet staging distinct avec ses propres clés, Auth, Storage, secrets et configuration Resend. Ne jamais copier les secrets de production. Pour les tests autorisés, utiliser la clé de test et l'expéditeur `onboarding@resend.dev` selon les limites Resend.
5. Démarrer la stack locale uniquement quand prêt à tester les migrations ; examiner tout échec sur un schéma local jetable sans lancer `db reset` automatiquement.
6. Construire une baseline compatible avec le schéma réellement observé, tester les correctifs sur staging, puis soumettre un plan distinct avant toute modification de production.

## Fichiers d'inventaire

- Les requêtes de catalogue reproductibles, toutes en lecture seule : [`../supabase/production_inventory_readonly.sql`](../supabase/production_inventory_readonly.sql).
- Le dump de schéma n'a pas été créé pendant cette mission.
