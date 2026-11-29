# Audit ciblé de sécurité Storage

Date : 2026-11-23  
Mode : analyse locale du code et migrations ; requêtes de catalogue PostgreSQL en lecture seule. Aucun objet, chemin, fichier ou contenu client n'a été lu. Aucune policy, donnée ou configuration n'a été modifiée. Aucun test de téléchargement n'a été lancé sur la production.

## 1. Synthèse

**Risque élevé en production pour les images produits.** Le bucket `product-covers` est public ; l'API Storage ne dispose que d'une policy INSERT trop large, tandis que la table `product_images` autorise publiquement la lecture de toutes les lignes (`USING (true)`). Les chemins d'images de produits brouillons/inactifs peuvent donc être énumérés par l'API de base puis téléchargés via URL publique. Même une policy SQL correctement filtrée ne pourrait pas protéger un objet dont l'URL publique est déjà connue.

Le bucket privé `product-files` n'a aucune policy `storage.objects` observée : les opérations Storage des clients sont bloquées. Le code d'édition attend en outre `product_files.storage_path`, alors que la colonne de production est `file_path`. Le bucket `avatars` utilisé par le frontend et la fonction de suppression n'existe pas dans l'inventaire de production.

Le fichier local de suppression de compte appelle `auth.admin.deleteUser` **avant** de nettoyer les objets. Supabase documente que la suppression d'un utilisateur échoue s'il possède encore des objets Storage. Le fichier ne nettoie ensuite que `avatars`, pas les médias produits. La fonction distante est active, mais sa source déployée n'a pas été comparée au fichier local.

## 2. Constat production

### 2.1 Buckets et limites

Inventaire `storage.buckets` (lecture seule) :

| Bucket | Public | Taille maximale | Types MIME |
|---|---:|---:|---|
| `product-covers` | Oui | Non définie | Non définis |
| `product-files` | Non | Non définie | Non définis |
| `avatars` | Absent | — | — |

`storage.objects` a RLS activé et les rôles `anon`/`authenticated` ont les privilèges SQL de table, mais RLS ne laisse passer que les opérations couvertes par une policy. `service_role` contourne RLS : toute opération administrative doit donc rester côté serveur et être étroitement limitée.

### 2.2 Policies Storage et politiques des métadonnées

La seule policy retournée pour `storage.objects` est :

| Commande | Rôle | Condition |
|---|---|---|
| INSERT | `authenticated` | `WITH CHECK (bucket_id = 'product-covers')` |

Aucune policy SELECT, UPDATE ou DELETE n'a été trouvée sur `storage.objects`. La policy INSERT ne vérifie ni le propriétaire du produit, ni le chemin, ni le type ou la taille du fichier. Ainsi, tout utilisateur authentifié peut tenter d'ajouter un objet à n'importe quel chemin du bucket `product-covers`. Les politiques RLS ne restreignent pas cet INSERT à son magasin.

Sur `public.product_images`, la policy `product_images_public_read` retourne `true` au rôle `public`; `anon` a le privilège SELECT sur cette table. Les policies propriétaire INSERT/UPDATE/DELETE vérifient le magasin via `products.store_id` et `owns_store`, mais elles ne compensent pas le SELECT public non filtré. La policy restrictive de `products` filtre bien les produits publics selon leur statut et l'état du magasin ; cette restriction n'est **pas** reproduite sur les lignes `product_images`.

Les contrôles de production ont utilisé des requêtes catalog-only, notamment :

```sql
SELECT policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects';
```

```sql
SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('product_images', 'product_files', 'products', 'stores');
```

Les deux requêtes sont en lecture seule ; elles ne lisent pas les lignes ni les fichiers des clients.

### 2.3 URL publique, téléchargement API et listing

Ces accès ne sont pas équivalents :

- **GET par URL publique** : dans un bucket public, Supabase sert le fichier sans vérifier la policy SELECT de `storage.objects`. Toute personne qui connaît l'URL/chemin peut le télécharger. C'est le comportement documenté pour les buckets publics.
- **Listing via Storage API `.list()`** : opération distincte, protégée par RLS/SELECT. Aucune policy SELECT Storage n'existe ; le listing Storage standard est donc bloqué pour `anon` et `authenticated`.
- **Lecture/téléchargement via l'API Storage authentifiée** : distinct du GET public ; l'opération authentifiée requiert une policy SELECT applicable. Aucune n'existe sur `storage.objects`, donc elle est bloquée pour les rôles clients.
- **Découverte des chemins** : malgré l'absence de listing Storage, l'API de base permet à `anon` de lire `product_images` et ses `storage_path` à cause de `USING (true)`. Les chemins obtenus peuvent être employés avec le GET public.

Le code utilise `getPublicUrl`, qui construit une URL mais n'effectue pas lui-même le téléchargement. Les comportements HTTP ci-dessus sont établis à partir de la configuration observée et de la documentation Supabase ; aucun GET, listing ou téléchargement n'a été envoyé à la production afin de ne pas accéder aux fichiers clients.

Références : [modèle public/privé des buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals), [contrôle d'accès Storage](https://supabase.com/docs/guides/storage/security/access-control), [opérations SELECT `object.list` et `object.get_authenticated`](https://supabase.com/docs/guides/storage/schema/helper-functions), [comportement des buckets publics](https://supabase.com/kb/troubleshooting/why-cant-i-uploadlistetc-my-public-bucket-Z6CmGt).

### 2.4 Propriété des objets et historique

Les colonnes production ne sont pas interchangeables :

- `storage.objects.owner` est de type UUID et est dépréciée par Supabase.
- `storage.objects.owner_id` est du texte ; la documentation Storage décrit cette colonne comme le sujet JWT (`sub`) du compte ayant créé l'objet. Les créations via service key ou Dashboard peuvent ne pas avoir de propriétaire utilisateur.
- `auth.uid()` est l'identité de la requête JWT.
- `public.stores.owner_id` est le propriétaire **métier** du magasin ; il est distinct du propriétaire de l'objet Storage. Pour les produits, la relation métier passe par `products.store_id` puis `stores.owner_id`.

L'agrégat de `storage.objects` n'a retourné que des nombres et dates, sans identifiant ni chemin : 18 objets dans `product-covers`, aucun dans `product-files`. Les 18 avaient `owner` et `owner_id` non nuls ; leurs valeurs étaient égales après conversion de `owner` en texte. Le plus ancien objet observé date du 2026-09-06. Ces objets précèdent la migration locale du 2026-11-14, mais la date d'application des règles de production est inconnue. Aucun objet `avatars` n'a pu être inventorié puisque le bucket est absent.

Les policies locales de médias vérifient le propriétaire métier via le produit, le magasin et `auth.uid()` ; elles ne supposent pas que `storage.objects.owner_id` est le propriétaire du magasin. C'est une séparation appropriée à préserver. Les objets sans propriétaire (s'il en existe dans d'autres environnements ou ultérieurement) ne doivent pas être attribués ou supprimés par inférence.

### 2.5 Suppression de compte

La CLI retourne `delete-account` comme `ACTIVE` (version 5, `verify_jwt=true`). Cette métadonnée ne prouve pas que le code distant correspond au fichier local ; aucune source de fonction distante n'a été récupérée.

[delete-account/index.ts:62](../supabase/functions/delete-account/index.ts#L62) appelle `adminClient.auth.admin.deleteUser` avant tout nettoyage Storage. La liste et la suppression d'objets du bucket `avatars` ne commencent qu'ensuite ([lignes 69–79](../supabase/functions/delete-account/index.ts#L69)). Le nettoyage est limité à un préfixe et `limit: 1000`, sans pagination ; la fonction ne traite ni `product-covers` ni `product-files`.

La fonction est appelée depuis [AccountSecurityActions.tsx:137](../src/Pages/settings/AccountSecurityActions.tsx#L137). La migration d'archivage met `stores.owner_id` à NULL et le statut du magasin à inactive ([migration 20261023, lignes 144–164](../supabase/migrations/20261023_auth_onboarding_and_account_retention.sql#L144)). Ce trigger ne transfère ni ne supprime les objets Storage.

La documentation Supabase indique que la suppression Auth échoue tant que l'utilisateur possède des objets Storage ([suppression d'utilisateurs](https://supabase.com/docs/guides/auth/managing-user-data#deleting-users)). Pour un compte qui possède une image produit, la suppression peut donc retourner 409 avant d'atteindre le code de nettoyage. Même après suppression réussie, la liste `avatars` échouera si le bucket absent n'est pas créé. Les identifiants des propriétaires des 18 objets n'ont pas été consultés ; il n'est pas établi quels comptes sont concernés.

## 3. Migrations locales

La production n'a pas la même configuration que les migrations locales. Les migrations locales sont des propositions de structure, **pas** la preuve de l'état distant.

### Images (`20261114_product_edit_inventory.sql`)

- La policy de lignes `product_images_public_select` limite les images publiques aux produits `published` de magasins `active`, avec une branche propriétaire pour l'édition ([lignes 279–358](../supabase/migrations/20261114_product_edit_inventory.sql#L279)).
- Le bucket `product-covers` est néanmoins créé `public=true`, avec limite 5 MiB et MIME image ([lignes 361–371](../supabase/migrations/20261114_product_edit_inventory.sql#L361)).
- Les policies Storage INSERT et DELETE utilisent le deuxième dossier du chemin pour retrouver le produit puis vérifient `stores.owner_id = auth.uid()` ([lignes 375–425](../supabase/migrations/20261114_product_edit_inventory.sql#L375)). Il n'y a pas de policy Storage SELECT ou UPDATE.
- Le chemin frontend `products/<productId>/<uuid>.<extension>` ([productsService.ts:521–550](../src/services/productsService.ts#L521)) correspond au test du deuxième dossier.
- La policy SQL de lignes publiée ne rend pas le contenu du bucket public privé : un GET par URL connue contourne les policies Storage.

### Fichiers numériques (`20261120_product_details_persistence.sql`)

- La migration crée/configure `product-files` privé avec une limite de 50 MiB et une liste MIME ([lignes 134–160](../supabase/migrations/20261120_product_details_persistence.sql#L134)).
- Elle propose des policies Storage SELECT/INSERT/DELETE basées sur le produit et le magasin ([lignes 163–225](../supabase/migrations/20261120_product_details_persistence.sql#L163)). Aucune policy UPDATE n'est nécessaire au flux actuel, qui utilise `upsert: false`.
- Ces policies n'existent pas en production ; le bucket privé bloque donc les opérations Storage ordinaires.
- La table locale attend `storage_path`; la production a `file_path`. La comparaison de schéma doit être résolue avant de reprendre cette migration.

### Avatars

Aucune migration locale recherchée ne crée le bucket `avatars`, alors que le code l'utilise. Il ne faut pas supposer qu'un bucket standard existe ou qu'il sera créé automatiquement.

## 4. Code frontend et Edge Functions

La recherche récursive dans `src/` et `supabase/functions/` n'a trouvé des appels Storage directs que dans les emplacements ci-dessous. Les appels `.from("product_images")` et `.from("product_files")` sont des requêtes de tables, pas des opérations Storage.

| Fonctionnalité et appelant | Opération | Résultat / dépendance |
|---|---|---|
| Édition : [ProductsNew.tsx:633](../src/Pages/products/ProductsNew.tsx#L633) → [updateProductWithAssets](../src/services/productsService.ts#L608) → [uploadProductImage](../src/services/productsService.ts#L521) | Upload vers `product-covers`, `upsert:false`; puis insertion de la ligne `product_images`. | L'upload évite les besoins SELECT/UPDATE de l'upsert, mais la policy production autorise tout utilisateur authentifié à choisir un chemin arbitraire du bucket. |
| Création : [ProductsNew.tsx:647](../src/Pages/products/ProductsNew.tsx#L647) → [createProductWithAssets](../src/services/productsService.ts#L1046) | Crée le produit, téléverse ensuite images/fichier numérique. | Les médias sont téléversés immédiatement même si le statut choisi est `draft` ([ProductsNew.tsx:599](../src/Pages/products/ProductsNew.tsx#L599)). Le chemin public est donc disponible avant publication. |
| Aperçu produit et marketplace : [productsService.ts:447](../src/services/productsService.ts#L447), [marketplace.service.ts:53](../src/Pages/marketplace/marketplace.service.ts#L53) | `getPublicUrl` sur `product-covers`. Le listing marketplace appelle le service depuis [Marketplace.tsx:75](../src/Pages/marketplace/Marketplace.tsx#L75) ; la page détail depuis [MarketplaceProductDetails.tsx:108](../src/Pages/marketplace/MarketplaceProductDetails.tsx#L108). | Produit une URL publique ; ne vérifie ni statut ni accès. Le service charge les chemins via la relation `product_images`. |
| Fichier numérique : [ProductsNew.tsx:633–647](../src/Pages/products/ProductsNew.tsx#L633) → [uploadDigitalFile](../src/services/productsService.ts#L933) / [saveProductFile](../src/services/productsService.ts#L989) | Upload `product-files`, `upsert:false`, puis écrit les métadonnées. | Le bucket privé n'a pas de policy Storage en production et la colonne attendue diffère. Aucun `download()`, `createSignedUrl()` ou équivalent de livraison client n'a été trouvé. Le composant [DigitalFileUpload.tsx](../src/Pages/products/DigitalFileUpload.tsx) collecte le fichier ; il ne le sert pas à l'acheteur. |
| Réglages/avatar : [GeneralSettings.tsx:215–232](../src/Pages/settings/GeneralSettings.tsx#L215), [ProfileInformation.tsx:256–280](../src/Pages/settings/ProfileInformation.tsx#L256) | Upload vers `avatars` avec `upsert:true`, puis `getPublicUrl`. | Le bucket est absent en production. Si le bucket est ajouté, l'upsert nécessite INSERT et, en cas de remplacement, SELECT et UPDATE ; ce dernier doit avoir USING et WITH CHECK limités au préfixe utilisateur. |
| Suppression de compte : [delete-account/index.ts:69–79](../supabase/functions/delete-account/index.ts#L69) | `.list()` puis `.remove()` sur `avatars`, via le client service-role. | Bucket absent ; traitement après `deleteUser`, limite 1000 et seulement ce bucket. Le service-role contourne RLS et doit rester réservé à cette Edge Function. |

Autres appels Storage directs du service produits : `getPublicUrl` ligne 447, upload image ligne 543, upload fichier numérique ligne 954, suppressions/cleanup lignes 808, 817, 850, 877 et 1037 dans [productsService.ts](../src/services/productsService.ts#L447). Les méthodes d'édition et de création qui les déclenchent sont tracées dans la première colonne du tableau. Les `.from("product_images")` / `.from("product_files")` aux lignes 584, 654, 662, 865 et 999 accèdent aux tables Postgres, pas au bucket. Aucun autre appel Storage direct n'a été trouvé dans `src/` ou `supabase/functions/`.

Le code frontend ne contient pas d'opération Storage `.list()` ou `.download()` pour les médias produits, ni de création d'URL signée. L'upload numérique présent dans le formulaire ne démontre donc pas une livraison numérique fonctionnelle.

## 5. Matrice d'accès actuelle

`SELECT` ci-dessous désigne l'API Storage (listing ou lecture authentifiée), pas un GET par URL publique. Les résultats d'API sont déduits des policies/RLS et du comportement documenté ; aucun accès réseau à un fichier de production n'a été testé.

| Bucket / opération | Anonyme | Marchand A/B authentifié | Acheteur authentifié non propriétaire | `service_role` |
|---|---|---|---|---|
| `product-covers` — GET via URL publique connue | Autorisé, même sans policy SELECT | Autorisé | Autorisé | Autorisé |
| `product-covers` — lecture de `product_images` via API DB | Autorisée pour toutes les lignes par `USING (true)`, dont chemins de brouillons/inactifs | Idem | Idem | Autorisée |
| `product-covers` — Storage `.list()` | Refusé : pas de policy SELECT `storage.objects` | Refusé | Refusé | Autorisé (bypass RLS) |
| `product-covers` — upload INSERT | Refusé par rôle/policy | Autorisé à tout chemin du bucket ; aucun contrôle de propriété métier | Même autorisation trop large | Autorisé |
| `product-covers` — update / overwrite (`upsert`) | Refusé par RLS | Refusé : aucune policy SELECT/UPDATE | Refusé | Autorisé |
| `product-covers` — remove | Refusé par RLS | Refusé : aucune policy DELETE | Refusé | Autorisé |
| `product-files` — URL publique / téléchargement API / listing | Refusé : bucket privé, aucune policy Storage | Refusé : aucune policy Storage | Refusé | Autorisé |
| `product-files` — upload / update / remove | Refusé par RLS | Refusé : aucune policy Storage | Refusé | Autorisé |
| `avatars` — toute opération | Impossible : bucket absent | Impossible : bucket absent | Impossible : bucket absent | Impossible jusqu'à création du bucket |

Les privilèges SQL de `storage.objects` sont accordés à `anon` et `authenticated`, mais RLS reste déterminant. Pour les métadonnées, `anon` peut lire `public.product_images` et ne peut pas lire `public.product_files`; `authenticated` peut lire les deux, sous leurs RLS respectives. Cette distinction entre tables métier et `storage.objects` est essentielle.

## 6. Risques classés

| Gravité | Risque | Preuve |
|---|---|---|
| **Élevée** | Chemins d'images de brouillons/inactifs exposés ; les URLs du bucket public permettent ensuite le GET sans policy Storage. | Policy production `product_images_public_read USING (true)`, grant SELECT `anon`, bucket `product-covers` public ; upload immédiat du brouillon dans [productsService.ts](../src/services/productsService.ts#L521). |
| **Élevée** | Tout utilisateur authentifié peut téléverser du contenu arbitraire dans le bucket public, sans appartenance au produit, limite de taille ou MIME. | Unique policy `storage.objects` production : INSERT avec `bucket_id` seulement ; configuration bucket sans limite. |
| **Élevée** | Fichiers numériques inopérants côté client et aucune livraison sécurisée à l'acheteur. | Bucket privé sans policies Storage ; différence `file_path`/`storage_path` ; absence d'appel signé/téléchargement dans le code. |
| **Élevée** | Suppression Auth peut échouer pour un utilisateur possédant des objets ; nettoyage incomplet ou jamais atteint. | `deleteUser` avant nettoyage dans [delete-account/index.ts:62](../supabase/functions/delete-account/index.ts#L62), nettoyage avatar seulement après ; Supabase refuse Auth delete tant qu'il reste des objets détenus. |
| **Moyenne** | Upload d'avatar inutilisable. | `avatars` absent en production et utilisé avec `upsert:true` dans deux pages. |
| **Moyenne** | Suppression de médias produits échoue pour les clients ; échec de cleanup après édition/création peut laisser des objets orphelins. | Pas de policy DELETE Storage production ; plusieurs appels `.remove()` dans [productsService.ts](../src/services/productsService.ts#L807). |
| **Moyenne** | Ressources historiques sans propriétaire métier après archivage ou création par service-role/Dashboard. | Champs Storage et `stores.owner_id` ont des sémantiques distinctes ; le trigger d'archivage ne modifie pas Storage. Aucun propriétaire nul n'a été observé parmi les 18 objets actuels, sans garantie sur d'autres environnements. |

## 7. Corrections proposées — sans application

Toutes les corrections SQL ci-dessous sont des propositions pour une **nouvelle migration forward-only**, après baseline/réconciliation de la production. Ne pas modifier/réjouer les anciennes migrations directement.

### A. Filtrer les chemins de métadonnées publiques

Remplacer la policy de lecture non filtrée de `product_images` par une condition métier (exemple à adapter au nom exact retenu) :

```sql
DROP POLICY IF EXISTS product_images_public_read ON public.product_images;
CREATE POLICY product_images_published_read
ON public.product_images
FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id = product_images.product_id
      AND p.status = 'published'
      AND s.status = 'active'
  )
  OR EXISTS (
    SELECT 1
    FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id = product_images.product_id
      AND s.owner_id = (SELECT auth.uid())
  )
);
```

Cette policy protège la **découverte des chemins par API DB**, pas le GET d'une URL d'un bucket public déjà connue. Dépend de la cohérence des statuts produit/magasin et de la policy RLS de `products`. Risque : des consommateurs publics qui lisent des images de produits non publiés ne les verront plus, ce qui est souhaité mais doit être testé.

### B. Restreindre les uploads/suppressions `product-covers`

Garder une policy INSERT permissive existante mais la contraindre par une policy restrictive fondée sur le produit et son propriétaire métier :

```sql
DROP POLICY IF EXISTS product_covers_insert_scope_guard ON storage.objects;
CREATE POLICY product_covers_insert_scope_guard
ON storage.objects
AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (
  bucket_id <> 'product-covers'
  OR EXISTS (
    SELECT 1
    FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
  )
);
```

Créer séparément une policy DELETE permissive, restreinte au même bucket et au même lien produit→magasin :

```sql
CREATE POLICY product_covers_owner_delete
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'product-covers'
  AND EXISTS (
    SELECT 1
    FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
  )
);
```

Le frontend ne fait pas de listing Storage pour les images. Si une telle UI est ajoutée, son SELECT doit viser `object.list` et le seul magasin du demandeur :

```sql
CREATE POLICY product_covers_owner_list
ON storage.objects
FOR SELECT TO authenticated
USING (
  storage.allow_only_operation('object.list')
  AND bucket_id = 'product-covers'
  AND EXISTS (
    SELECT 1
    FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
  )
);
```

Ne pas ajouter de policy UPDATE pour les images tant que le frontend garde `upsert:false`. Si un upsert devient requis, son UPDATE doit avoir les deux clauses, chacune vérifiant le bucket et l'appartenance métier :

```sql
CREATE POLICY product_covers_owner_update
ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'product-covers'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
  )
)
WITH CHECK (
  bucket_id = 'product-covers'
  AND EXISTS (
    SELECT 1 FROM public.products AS p
    JOIN public.stores AS s ON s.id = p.store_id
    WHERE p.id::text = (storage.foldername(name))[2]
      AND s.owner_id = (SELECT auth.uid())
  )
);
```

Dépend du chemin existant `products/<productId>/<filename>` et du schéma `products.store_id`/`stores.owner_id`. Risque : upload ou suppression de chemins qui ne suivent pas cette convention échouera ; tester le cleanup produit. Ne pas utiliser `owner_id` Storage à la place du propriétaire métier.

### C. Décider du traitement des brouillons

Une policy `SELECT` ne peut pas protéger le GET public d'un objet dans `product-covers`. Deux architectures sûres sont possibles :

1. **Bucket privé de brouillons, public après publication** : créer un bucket draft privé avec limite/MIME ; uploader et prévisualiser via URL signée ; lors de la publication, une Edge Function vérifie que le marchand possède le produit et que celui-ci peut être publié, puis copie/promote les objets dans le bucket public. Le frontend doit choisir le bucket, utiliser des URL signées en brouillon et actualiser les chemins après publication. Risque : URLs/paths cassés au changement de statut, cache et opérations de copie.
2. **Tout conserver privé** : rendre le bucket privé et générer des URLs signées dans le frontend ou une Edge Function pour chaque affichage. Cela exige de modifier le storefront/marketplace et de gérer expiration/renouvellement ; risque de dégradation cache/performance.

Ne pas simplement passer le bucket existant à `public=false` sans adapter les consommateurs : `getPublicUrl` ne fournit pas d'autorisation pour un bucket privé.

Exemple de création (non exécuté) d'un bucket privé réservé aux brouillons :

```sql
INSERT INTO storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-covers-draft', 'product-covers-draft', false, 5242880,
   ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;
```

Ses policies INSERT/SELECT/DELETE devront toutes être limitées au préfixe produit et au propriétaire métier, comme ci-dessus. L'accès de prévisualisation privé nécessite une policy de lecture restreinte au propriétaire ; le GET public ne doit pas être activé pour ce bucket.

### D. Rétablir un accès métier au bucket privé `product-files`

Après alignement de la table et des chemins, migrer les policies de la migration locale (SELECT/INSERT/DELETE via `products` → `stores`, second segment du chemin = produit, propriétaire métier = `auth.uid()`). Le bucket doit rester privé. L'UPDATE n'est pas requis tant que l'upload reste `upsert:false`.

Pour livrer un fichier à un acheteur, ne pas accorder une policy générale à tous les acheteurs authentifiés. Ajouter une Edge Function qui vérifie la commande payée et l'item acheté, puis retourne une URL signée à durée limitée. Cela nécessite une décision produit sur l'entitlement et une modification frontend ; risque d'accès inter-commandes si la vérification d'achat est incomplète.

### E. Ajouter ou remplacer le bucket `avatars`

Décider d'abord si les avatars doivent être publics. Si oui, une migration peut créer le bucket avec limites MIME/taille :

```sql
INSERT INTO storage.buckets
  (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 5242880,
   ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;
```

Les policies INSERT/DELETE doivent vérifier `bucket_id = 'avatars'` et `(storage.foldername(name))[1] = (SELECT auth.uid())::text`. Exemple non exécuté :

```sql
CREATE POLICY avatars_owner_insert
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

CREATE POLICY avatars_owner_delete
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);
```

Le code écrit déjà sous `<auth.uid()>/...` ([GeneralSettings.tsx:215](../src/Pages/settings/GeneralSettings.tsx#L215), [ProfileInformation.tsx:256](../src/Pages/settings/ProfileInformation.tsx#L256)). Comme il met `upsert:true`, une policy INSERT seule ne suffit pas pour remplacer un objet : soit modifier le frontend en `upsert:false` et gérer explicitement les anciens fichiers, soit ajouter des policies SELECT/UPDATE précisément contraintes (UPDATE avec USING + WITH CHECK sur le même préfixe). Risque : anciens avatars non supprimés et URLs publiques persistantes. Cible : même migration forward-only de configuration Storage après validation du besoin d'avatar public.

### F. Corriger l'ordre et le périmètre de suppression de compte

Modification nécessaire de l'Edge Function : déterminer la politique de conservation des médias (suppression ou transfert/archivage), traiter les objets associés au magasin et à ses produits avec pagination, vérifier les erreurs, puis appeler `auth.admin.deleteUser`. Ne jamais supprimer des médias métier uniquement parce que l'utilisateur Auth disparaît. Le bucket `avatars` doit être créé ou son nettoyage retiré/adapté. Le résultat ne doit pas annoncer un nettoyage complet si une étape échoue.

Cette correction exige une modification de fonction, potentiellement une Edge Function d'archivage et des mises à jour de chemins/métadonnées. Dépend de la décision RGPD/conservation et du traitement des 18 objets existants. Risque élevé de supprimer des médias encore nécessaires au magasin ou de laisser des objets orphelins. Pas de SQL nécessaire si les chemins et politiques existants suffisent ; un changement de schéma peut devenir nécessaire selon l'option d'archivage.

## 8. Plan de tests locaux (à exécuter après autorisation)

Ne pas lancer ces tests maintenant : aucun `supabase start`, `db reset` ou replay de migration n'a été exécuté.

| Identité | Scénario | Résultat attendu après correction |
|---|---|---|
| Anonyme | Lire la relation `product_images` d'un produit draft/archived ou d'une boutique inactive. | Aucune ligne ni chemin révélé. |
| Anonyme | GET URL publique d'une image publiée, active et promue. | Téléchargement permis. |
| Anonyme | GET URL d'un objet de brouillon dans le bucket privé. | Refus/absence d'URL signée ; ne pas tester avec un fichier de production. |
| Anonyme | Appeler `.list()` sur le bucket public. | Refusé ; la visibilité publique d'une URL ne donne pas le droit de lister. |
| Marchand A | Upload `upsert:false` sous le chemin d'un produit A. | Autorisé ; metadata reliée au produit A. |
| Marchand A | Upload sous le chemin d'un produit B, d'un produit inexistant ou d'un autre bucket. | Refusé par policy. |
| Marchand A | Supprimer son objet A puis l'objet B ; tenter aussi update/upsert sur les deux. | Suppression A permise si prévue, B refusée ; update refusée tant qu'aucune policy UPDATE dédiée n'est décidée. |
| Marchand B | Répéter les cas A en inversant les propriétaires. | Aucun accès aux assets de A. |
| Acheteur authentifié | Lire une image publiée par URL publique ; demander le fichier numérique d'une commande payée puis non payée. | Image publiée disponible ; URL numérique signée seulement pour l'achat vérifié, jamais pour le produit d'un autre ou une commande impayée. |
| Acheteur authentifié | Upload, listing ou suppression des médias d'un marchand. | Refusé. |
| Utilisateur non propriétaire | Utiliser l'API authentifiée `download()` sur un chemin d'un autre marchand. | Refusé, même si un GET public reste public pour les images promues. |
| Marchand propriétaire / suppression compte | Compte avec avatar, images et fichier numérique ; inclure plus de 1000 objets et un objet historique `owner_id` nul créé localement via service-role. | Nettoyage/transfert paginé avant Auth delete ; aucun succès partiel présenté comme complet ; magasin archivé selon la décision de conservation. |
| Tous | Refaire les mêmes tests avec objet Storage dont `owner_id` n'est pas égal au propriétaire métier, et avec `stores.owner_id=NULL`. | L'autorisation suit la règle métier décidée ; aucune équivalence implicite `owner`/`owner_id`/`auth.uid()`/propriétaire boutique. |

Les tests nécessitent des objets synthétiques en local, des comptes A/B séparés, un acheteur et une session anonyme. Ils doivent couvrir listing et GET séparément, ainsi que l'API DB `product_images` et l'API Storage.

## 9. Limites et éléments non vérifiés

- Aucun chemin, UUID propriétaire, nom de fichier ou contenu client n'a été récupéré.
- Le décompte d'objets est agrégé par bucket ; les identités propriétaires et les chemins n'ont pas été consultés.
- Aucun appel HTTP public réel, listing Storage ou téléchargement authentifié n'a été exécuté sur la production. Le comportement est déterminé à partir des policies, privilèges, configuration bucket et documentation officielle.
- La date d'introduction des policies de production et l'historique exact des objets n'ont pas été établis.
- Aucun compte réel n'a été supprimé ; l'échec conditionnel lié aux objets possédés vient du comportement documenté par Supabase et de l'ordre du code.
- Aucun test local n'a été exécuté ; aucun démarrage/reset/migration n'a eu lieu.
- Les données de commande, contenus Storage, journaux de fichiers et clés/secrets n'ont pas été consultés.

## 10. Décisions nécessaires avant la Mission 3

1. Les images des produits brouillons doivent-elles être privées jusqu'à publication ? Choisir entre bucket draft + promotion serveur et bucket privé avec URLs signées.
2. Les images publiées doivent-elles rester téléchargeables publiquement par URL connue ? Si oui, accepter ce modèle et ne jamais y placer de contenu non public.
3. Le listing de `product-covers` est-il nécessaire à une fonctionnalité ? Le frontend actuel lit les chemins via les tables, pas via `.list()`.
4. Les avatars sont-ils publics ? Faut-il créer `avatars`, ou remplacer cette fonctionnalité ? Choisir `upsert:false` vs politiques UPDATE contrôlées.
5. Comment les acheteurs autorisés récupèrent-ils les fichiers numériques : Edge Function et URL signée, avec quel état de paiement et quelle durée ?
6. Lors d'une suppression de compte, faut-il supprimer ou archiver/transférer les assets du magasin ? Quelle durée de conservation s'applique ?
7. Comment traiter les objets historiques/service-role et les objets liés à un magasin dont `owner_id` devient NULL ?
8. Quelle limite de taille et quelles catégories MIME exactes appliquer à chaque bucket ?
9. Autorisez-vous la création d'un staging local et le replay contrôlé des migrations une fois le plan de test et la réconciliation validés ?
