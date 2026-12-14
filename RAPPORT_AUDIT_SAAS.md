# Rapport d'audit — VendorShell (SaaS e-commerce multi-boutiques)

**Date :** 9 décembre 2026
**Périmètre :** application frontend `src/`, base Supabase (`supabase/migrations`, `functions`, `tests`, `config.toml`), configuration de build.
**Méthode :** revue statique de ~30 000 lignes de TypeScript/TSX et de ~2 940 lignes de SQL + 815 lignes d'Edge Functions. Vérifications exécutées : `tsc --noEmit`, `eslint src`, `vite build`, démarrage du serveur de dev et sondes HTTP sur le projet Supabase hébergé.
**Non couvert :** état réel de la base distante (pas de stack locale, Docker indisponible), exécution des tests SQL, tests de charge, rendu visuel (aucun navigateur installé dans l'environnement).

---

## 1. Synthèse exécutive

Le produit est **fonctionnellement avancé** et nettement mieux structuré que la moyenne des SaaS à ce stade : RLS activée sur toutes les tables, `search_path` figé sur toutes les fonctions `SECURITY DEFINER`, privilèges clients révoqués puis réaccordés explicitement, MFA TOTP prise en compte à la fois côté UI et en base, validation des images par signature binaire dans une Edge Function, et un jeu de tests SQL d'isolation multi-tenant qui existe réellement.

Les faiblesses ne sont pas des « trous de sécurité béants » mais **quatre familles de dettes** :

1. **Intégrité transactionnelle incomplète** — le vendeur peut réécrire des champs financiers de ses sous-commandes, et le checkout public ignore le stock, l'idempotence et le débit.
2. **Produit inachevé sur le numérique** — un acheteur ne peut pas télécharger le fichier qu'il a payé.
3. **Dette frontend** — composants monolithiques, données refetchées sans cache, fichiers morts, deux sources de police.
4. **Absence d'automatisation** — pas de CI, pas de `strict` TypeScript, tests SQL non exécutés automatiquement.

| Axe | Note | Commentaire |
|---|---|---|
| Modèle de données | 8/10 | Schéma cohérent, contraintes et index présents, FK correctes |
| RLS / sécurité base | 7/10 | Couverture complète, mais 3 policies trop larges sur les colonnes |
| Edge Functions | 7/10 | Auth et validation soignées, pas de rate limiting, nettoyage partiel |
| Frontend — architecture | 5/10 | Bon découpage services/hooks, mais composants de 1 000 à 2 000 lignes |
| Frontend — performance | 5/10 | Bundle 1,9 Mo, CSS 179 Ko, refetch en cascade |
| Tests & CI | 4/10 | Bons tests SQL, jamais automatisés, zéro test du checkout |
| UX / cohérence produit | 6/10 | Parcours solides, libellés FR/EN et liens de notification divergents |

**Verdict :** prêt pour une bêta fermée avec des marchands de confiance, **pas** pour une ouverture publique avec de l'argent réel tant que les points **P1 à P4** du top 10 ne sont pas corrigés.

---

## 2. Architecture générale

### 2.1 Stack

React 19 · TypeScript 5.6 · Vite 8 (Rolldown) · React Router 7 (data router, `createBrowserRouter`) · Tailwind 4 + design system à variables CSS `--vs-*` · Supabase (Postgres + Auth + Storage + Realtime + Edge Functions Deno) · Web Push (VAPID) · Resend.

### 2.2 Découpage

```
src/
  Context/     Authcontext, ProfileContext, StoreContext, StoreCartContext
  Pages/       auth, dashboard, marketplace, products, settings, store, leaderboard
  components/  layout (Navbar/Sidebar), ui, store, routing, Notifications
  services/    accès Supabase (products, orders, store, dashboard, notifications…)
  hooks/       useStore, useOrders, useDashboard, useNotifications, usePushNotifications
  lib/         supabase, appConfig, passwordPolicy, avatarStorage, csrf, rateLimiting
  utils/stats/ calculs de séries et agrégats
```

Le découpage **services → hooks → pages** est le bon reflexe et il est globalement respecté. Les pages consomment des services typés (`src/types/database.ts`, 515 lignes générées) plutôt que d'appeler `supabase` directement — sauf quelques exceptions dans les pages (`src/Pages/settings/ProfileInformation.tsx`, `src/Pages/settings/GeneralSettings.tsx`), ce qui crée deux chemins d'écriture pour la même table.

### 2.3 Routage

`src/router.tsx` déclare les routes protégées sous `/dashboard` avec `DashboardLayout`, et `ProtectedRoute` vérifie la session **puis** le niveau d'assurance MFA (`src/components/ProtectedRoute.tsx#L35-L72`), avec écran de challenge TOTP et déconnexion de secours. C'est une implémentation sérieuse, rare à ce niveau de produit.

Trois défauts concrets :

- **Chemins enfants en absolu** : `path: "/dashboard/marketplace/:productId"` et `"/dashboard/marketplace/:productId/edit"` (`src/router.tsx#L205`, `#L214`) au lieu de `"marketplace/:productId"`. React Router l'accepte, mais la route devient indépendante du layout parent : le rendu échappe au `DashboardLayout` et à son `Outlet`. À corriger en relatif.
- **Deux fichiers `MarketplaceList.tsx`** (`src/Pages/dashboard/` et `src/Pages/marketplace/`) : un seul des deux est importé, l'autre est mort.
- **Page absente des onglets réglages** : `SettingsTabs` n'expose que `general | notifications | security` (`src/Pages/settings/SettingsTabs.tsx#L14-L29`), alors que `ProfileInformation.tsx` (1 980 lignes, le plus gros fichier du dépôt) est orphelin. Le code de gestion de profil existe donc sans porte d'entrée UI.

### 2.4 Flux d'authentification

`AuthcontextProvider` → `session` (Supabase) → `ProtectedRoute` (MFA) → `ProfileProvider` → `StoreResolver` (charge la boutique par slug) → `StoreProvider` + `StoreCartProvider`. Le point de rupture est que **chaque page réinstancie `useStore()`** plutôt que de consommer un contexte partagé : sept appels indépendants (`src/hooks/useOrders.ts#L273`, `src/hooks/useDashboard.ts#L48`, `src/Pages/store/MyStore.tsx#L16`, `src/Pages/leaderboard/OrderPage.tsx#L192`, `src/Pages/marketplace/MarketplaceProductDetails.tsx#L130`, `src/Pages/marketplace/Marketplace.tsx#L33`, `src/Pages/dashboard/DahWallet.tsx#L87`) déclenchent chacun leur propre requête, sans cache ni déduplication.

---

## 3. Modèle de données

18 tables applicatives, toutes sous RLS, plus deux vues.

| Domaine | Tables | Notes |
|---|---|---|
| Identité | `profiles`, `auth.users` | 1:1, trigger d'initialisation révoqué aux clients |
| Boutique | `stores`, `store_settings`, `store_templates`, `store_template_assignments` | 1 boutique par propriétaire (`owner_id` unique) |
| Catalogue | `products`, `product_images`, `product_files` | limite de 4 images par produit appliquée en base |
| Vente | `orders`, `order_items`, `store_orders` | commande multi-vendeurs éclatée par boutique |
| Facturation | `plans`, `subscriptions`, `subscription_events` | lecture propriétaire seule |
| Engagement | `notifications`, `push_subscriptions`, `ai_usage` | `ai_usage.user_id` anonymisé à la suppression de compte |

Points de qualité à souligner :

- contraintes `CHECK` sur les statuts, les prix et les quantités négatives (`supabase/migrations/20261202040000_constraints_and_indexes.sql`), avec bascule `NOT VALID` → `VALIDATE` pour éviter les verrous longs ;
- index ciblés, dont `products_store_sku_idx` partiel ;
- anonymisation de `ai_usage.user_id` en `ON DELETE SET NULL` (`20261203020000_ai_usage_anonymize_on_user_delete.sql`) — réflexe RGPD correct ;
- `public_product_sales` est une vue en droits du propriétaire, **volontairement** filtrée sur produits publiés / boutiques actives, et n'expose qu'un agrégat (`20261204000000_product_schema_and_public_sales.sql#L63-L84`) : c'est le bon compromis pour afficher « X ventes » sans fuiter de commandes.

Deux incohérences de modèle :

- `orders` ne porte pas de `store_id` (le découpage est dans `store_orders`) mais `order_items.store_id` existe aussi : la même information est stockée deux fois, sans contrainte croisée garantissant la cohérence entre les deux.
- La devise est codée en dur `'XOF'` dans la fonction de commande (`supabase/migrations/20261201000000_baseline.sql#L136`, `#L210`), alors que `stores.currency` et `products` sont paramétrables. Tout le multi-devise est donc décoratif pour l'instant.

---

## 4. Sécurité

### 4.1 Points solides

- **RLS sur 100 % des tables applicatives**, avec gardes `RESTRICTIVE` en plus des policies permissives sur `products` et `profiles` : même une policy `USING(true)` ajoutée par erreur ne suffirait pas à ouvrir la table.
- **Fonctions `SECURITY DEFINER`** : `search_path` figé sur `''` ou `pg_catalog` partout, `EXECUTE` révoqué de `PUBLIC/anon/authenticated` sauf `owns_store()` et `authenticated_mfa_requirement_met()`, et `ALTER DEFAULT PRIVILEGES` pour les futures fonctions (`20261203000000_security_definer_privileges.sql`).
- **MFA réellement contraignante** : garde `mfa_assurance_guard` en base et vérification `aal2` côté route. Un JWT `aal1` ne suffit pas à lire les tables sensibles.
- **Storage** : chemins contraints (`products/<product_id>/<fichier>`, exactement deux segments), MIME et tailles limités, buckets privés pour les fichiers payants.
- **Edge Functions** : aucune n'accepte un `user_id` fourni par le client — le destinataire est toujours résolu depuis la base ou le JWT (`supabase/functions/delete-account/index.ts#L45-L62`, `send-push/index.ts#L177-L197`). C'est la faille classique du genre et elle est évitée.
- **`serve-product-image`** : validation UUID, contrôle de propriété, sniffing de signature (JPEG/PNG/GIF/WebP), `nosniff`, CSP `default-src 'none'`, pas de cache.
- **Aucun `dangerouslySetInnerHTML`, aucun `eval`** dans `src/`.

### 4.2 Failles à corriger

#### Élevé — P1 : le vendeur peut réécrire les montants de ses sous-commandes

La policy `store_orders_vendor_update` ne vérifie que `owns_store(store_id)`, **avant et après** (`supabase/migrations/20261201000000_baseline.sql#L1521-L1526`). Le `GRANT UPDATE` global accordé ensuite (`20261202050000_privileges_and_onboarding.sql#L31-L35`) écrase le grant colonne `UPDATE(order_status)` du baseline. Conséquence : un vendeur authentifié peut, via l'API REST, modifier `subtotal`, `currency`, `created_at`, ou remplacer `order_id` par celui d'une autre commande.

Le frontend emprunte exactement ce chemin en écriture : `src/services/orders.service.ts#L219-L231` fait `.from("store_orders").update({ order_status })` en s'appuyant sur ce grant large.

Impact : altération financière directe (sous-total utilisé pour les reversements), et lecture croisée conditionnelle de commandes tierces si l'UUID est connu (`orders_vendor_read`, `baseline#L1396-L1398`).

**Correction :** révoquer `UPDATE` sur `store_orders`, accorder `UPDATE(order_status)` seulement, et remplacer l'écriture directe par une RPC `update_store_order_status(p_store_order_id, p_status)` validant la propriété et les transitions autorisées. Ajouter un trigger `BEFORE UPDATE` refusant toute modification de `order_id`, `store_id`, `subtotal`, `currency`, `created_at`.

#### Élevé — P2 : checkout public sans stock, sans idempotence, sans débit

`create_multivendor_order` (`baseline#L92-L224`) valide correctement nom, téléphone, adresse, quantité (1–100), existence du produit, statut `published`, boutique `active`, et recalcule le prix depuis `products.price` — c'est bien fait. Mais :

- **aucun contrôle ni décrément de `stock_quantity`**, alors que la colonne et `track_inventory` existent depuis `20261204000000` : survente garantie sur les produits suivis ;
- **aucune idempotence** : l'UUID de commande est généré à chaque appel (`#L97`), un retry réseau duplique la commande ;
- **aucun rate limiting** : la fonction est exposée à `anon` (`#L1811-L1813`), donc n'importe qui peut créer des commandes et déclencher des notifications en boucle ;
- **variantes non validées** : `selected_variant` est inséré tel quel (`#L196`), sans vérifier l'existence dans `products.options` ni appliquer un prix de variante.

**Correction :** agréger les lignes par produit, `SELECT … FOR UPDATE`, puis `UPDATE products SET stock_quantity = stock_quantity - qty WHERE stock_quantity >= qty` (refus si 0 ligne) ; ajouter une clé d'idempotence envoyée par le client et une contrainte unique ; plafonner le panier ; rate limiter côté Edge ou Postgres.

#### Moyen — P3 : les fichiers numériques payés sont inaccessibles

`product_files` n'a de policy que pour le propriétaire (`baseline#L1409-L1436`) et le bucket `product-files` est privé sans policy de lecture acheteur. Un produit numérique vendu ne peut donc pas être livré. C'est à la fois un blocage produit et un risque de réclamation commerciale, pas une faille de sécurité.

**Correction :** Edge Function `download-product-file` qui vérifie l'existence d'une ligne `order_items` livrée pour ce produit et cet acheteur, puis renvoie une URL signée courte (5 min) — même modèle que `serve-product-image`.

#### Moyen — P4 : images de brouillon publiques

`product_images.storage_bucket` par défaut = `'product-covers'` (`20261202000000_product_files_and_images.sql#L22-L23`), bucket public (`20261202020000_storage_policies.sql#L7`). Une image de produit non publié reste téléchargeable par URL connue. La policy masque la ligne en base, pas l'objet dans Storage.

**Correction :** forcer `product-covers-draft` tant que le produit n'est pas `published`, promouvoir vers `product-covers` à la publication, et auditer les objets existants.

#### Moyen — P5 : policies trop larges sur les colonnes

| Table | Problème | Conséquence |
|---|---|---|
| `orders` | `SELECT` accordé sur toute la table, policy vendeur sur la ligne entière (`20261202050000#L24-L29`, `baseline#L1396-L1398`) | la vue `vendor_orders` minimise les colonnes, mais l'API REST les rend toutes : `total_amount` global et `customer_user_id` fuitent |
| `notifications` | `UPDATE` toutes colonnes (`baseline#L1372`) | un utilisateur réécrit `title`/`message`/`metadata` de ses notifications |
| `stores` | `UPDATE` toutes colonnes (`baseline#L1561-L1573`) | auto-activation du statut, changement de pays/devise |
| `products` | `UPDATE` toutes colonnes (`baseline#L1488`) | auto-gonflage de `sales_count` / `view_count` |

**Correction :** grants par colonne, ou vues/RPC dédiées pour les cas légitimes.

#### Moyen — P6 : contournement du premium

`guard_store_premium_settings` ne surveille que `banner_url`, `primary_color`, `secondary_color`, `font_family` (`baseline#L349-L383`). Les colonnes `template` et `accent_color` ajoutées après (`20261202030000_store_settings.sql#L5-L10`) ne sont pas contrôlées : un compte gratuit peut les modifier si le frontend les consomme.

#### Moyen — P7 : `delete-account` sans AAL2 et nettoyage partiel

`supabase/functions/delete-account/index.ts#L23-L80` : le JWT est bien vérifié deux fois et la phrase de confirmation est exigée, mais un token `aal1` suffit, même si l'utilisateur a enrôlé un facteur TOTP. Seuls les avatars sont nettoyés : les objets `product-covers*` et `product-files` restent orphelins, la boutique est archivée mais le catalogue demeure. La promesse de l'e-mail de confirmation (« vos données sont supprimées ») n'est donc pas tenue.

#### Faible — divers

- CORS `Access-Control-Allow-Origin: *` sur `delete-account` et `serve-product-image`, et `site_url` encore en `localhost:5173` dans `supabase/config.toml#L13-L19` : à figer sur le domaine de production.
- Comparaison non constant-time des secrets de webhook dans `send-notification-email` et `send-push`.
- Aucun plafond d'abonnements push par utilisateur : `send-push` diffuse en parallèle vers toutes les lignes (`send-push/index.ts#L217-L264`), amplification possible.
- `stores_public_read` expose `owner_id` des boutiques actives (`baseline#L1573`).
- `rls_auto_enable` journalise mais n'échoue pas si l'activation RLS rate (`baseline#L545-L570`), et les privilèges par défaut restent `ALL` pour les futures tables (`baseline#L2046-L2049`).

### 4.3 Sécurité côté client

- **`src/lib/csrf.ts` est du code mort** : il n'est importé nulle part, et son contenu (token en `sessionStorage`, `getSecureCookieConfig` avec `httpOnly`) ne peut de toute façon pas fonctionner côté navigateur. Le modèle Supabase repose sur un JWT en en-tête `Authorization`, donc le CSRF classique ne s'applique pas : le fichier est à supprimer plutôt qu'à brancher.
- **`src/lib/rateLimiting.ts`** est une `Map` en mémoire, réinitialisée à chaque rechargement et contournable en désactivant le JS. Utile comme garde anti-double-clic, inutile comme sécurité. Le vrai rate limiting doit être côté Edge/Postgres.
- **Pas de redirection ouverte** détectée sur `reset-password` / `signin` : les cibles sont codées en dur.
- **Aucun secret côté client** : seules les clés `VITE_` publiques sont exposées (`VITE_SUPABASE_URL`, clé `publishable`, VAPID public), ce qui est correct.
- **Erreurs** : les messages Supabase bruts sont parfois affichés tels quels (`.message` propagé dans les `throw new Error`), ce qui révèle des noms de contraintes SQL. Risque faible mais évitable.

---

## 5. Qualité du code et performance

### 5.1 Fichiers monolithiques

| Fichier | Lignes | Problème |
|---|---:|---|
| `src/Pages/settings/ProfileInformation.tsx` | 1 980 | orphelin, non monté dans les onglets |
| `src/services/dashboard.service.ts` | 1 592 | cinq fonctions analytics + calculs mélangés |
| `src/services/productsService.ts` | 1 433 | CRUD + images + fichiers + publication |
| `src/Pages/products/ProductsNew.tsx` | 1 256 | formulaire produit complet en un composant |
| `src/Pages/leaderboard/OrderPage.tsx` | 883 | |
| `src/components/layout/Sidebar.tsx` | 714 | |

Au-delà de 600 lignes, un composant devient difficile à tester et à faire évoluer. `ProductsNew.tsx` devrait être découpé en sections (les sous-composants `ProductPricing`, `ProductImages`, `ProductShipping`, `ProductPublication` existent déjà mais restent pilotés depuis le parent) et `dashboard.service.ts` séparé en `orders.analytics`, `revenue.analytics`, `store.analytics`.

### 5.2 Code mort

Vérifié par recherche d'imports : **19 fichiers ne sont jamais importés**, dont :

- `src/Pages/dashboard/MarketplaceList.tsx` (doublon) et les cinq composants `MarketplaceFilters/Grid/Pagination/Skeleton` + `MarketplaceToolbar`, tous remplacés par une implémentation unique dans `Marketplace.tsx` ;
- `src/utils/stats/*` (5 fichiers) et `src/types/stats.types.ts`, `src/types/order.types.ts` ;
- `src/Pages/store/StoreSettings.tsx`, `src/components/ui/DropdownMenu.tsx`, `src/lib/csrf.ts` ;
- `src/App.tsx` (remplacé par `main.tsx` + router).

Impact : ~2 500 lignes à maintenir sans effet, et un risque de confusion réelle (un correctif appliqué au mauvais `MarketplaceList.tsx` ne change rien à l'écran).

### 5.3 Data-fetching

- **`getDashboardSnapshot` est appelé six fois** (`src/services/dashboard.service.ts#L696`, `#L1015`, `#L1077`, `#L1212`, `#L1254`) — une fois par vue analytics plus une fois dans `getDashboardData`. Changer d'onglet refait les mêmes agrégats.
- **`useStore()` re-requête la boutique à chaque montage** (7 sites, cf. §2.4), sans cache partagé.
- **`subscribeToNotifications`** crée un canal Realtime (`src/services/notifications.service.ts#L239-L290`) : le filtrage doit être vérifié côté abonnement, sinon chaque client reçoit les événements de toutes les boutiques puis filtre côté client. À confirmer par un test Realtime réel, non exécutable ici.
- **Pas de bibliothèque de cache** (TanStack Query ou équivalent) : chaque navigation relance les requêtes, avec des états `loading` séparés par page.

### 5.4 Build et bundle

`vite build` passe. Sortie analysée : **1,9 Mo** au total.

| Chunk | Taille |
|---|---:|
| `charts-vendor` (recharts + d3) | 356 Ko |
| `react-vendor` | 282 Ko |
| `supabase-vendor` | 209 Ko |
| `index.css` | 179 Ko |
| `Settings` | 168 Ko |
| `ProductsNew` | 117 Ko |

Le code splitting par vendor est bien réglé (`vite.config.ts`). Deux gains faciles :

- **`index.css` à 179 Ko** : Tailwind 4 avec un fichier source de 59 Ko (`src/index.css`) chargé de définitions de variables `--vs-*`. Une partie est dupliquée avec les tokens shadcn (`--font-sans`, etc.). À auditer avec un rapport de couverture Tailwind.
- **recharts (356 Ko) n'est utilisé que par `DashChart.tsx`**, lui-même importé par `Dashboard.tsx` et `FinancePage.tsx`. Le chunk est déjà séparé mais chargé dès qu'on ouvre le dashboard ; un `React.lazy` sur `DashChart` le sortirait du chemin critique.

### 5.5 Typage et lint

`tsc --noEmit` passe et `eslint src` aussi, ce qui est un bon signal. Mais `tsconfig.app.json` **n'active ni `strict` ni `noUncheckedIndexedAccess`** : les `undefined` implicites ne sont pas détectés, ce qui explique la présence de gardes défensives `?.` un peu partout. Activer `strict` par étapes (`strictNullChecks` d'abord) est le meilleur retour sur investissement qualité du dépôt.

Aucun `any` ni `@ts-ignore` significatif (2 occurrences), aucun `TODO/FIXME`, mais **~60 `console.*`** dont certains en production (`src/lib/registerServiceWorker.ts#L26`), à envoyer vers un logger conditionnel `import.meta.env.DEV`.

### 5.6 PWA

`public/sw.js` gère correctement `push` et `notificationclick` (focus de l'onglet existant, sinon `openWindow`). Il manque un `manifest.webmanifest` et la balise `<link rel="manifest">` dans `index.html` : l'application n'est pas installable, alors que le service worker et les notifications push sont déjà en place. C'est le chaînon manquant le moins coûteux du produit.

---

## 6. UX et cohérence produit

- **Police Geist chargée deux fois** : `index.html#L8-L22` (deux liens Google Fonts + fallback `noscript`) **et** `src/index.css#L4` (`@fontsource-variable/geist`, self-hosted, 29 Ko de woff2). Garder fontsource et supprimer les liens Google : moins de requêtes tierces, meilleure confidentialité, chargement plus rapide.
- **Liens de notification divergents** : `NotificationCenter.tsx#L171`, `NotificationsPage.tsx#L35` et `public/sw.js#L63` construisent trois URL différentes pour la même notification de commande. Un seul helper partagé est nécessaire.
- **Bouton sans action** : `aria-label="Filtrer"` sans handler dans `NotificationCenter.tsx#L273-L279` — un contrôle annoncé par les lecteurs d'écran qui ne fait rien.
- **Langue** : interface majoritairement française, mais des en-têtes anglais subsistent (`Price`, `Sales`, `Views` dans le fichier mort `MarketplaceList.tsx`) et des messages d'erreur Supabase bruts en anglais remontent à l'utilisateur. Choisir le français partout, avec une table de correspondance pour les erreurs techniques.
- **États vides et erreurs** : `MarketplaceEmptyState`, `MarketplaceErrorState`, `MarketplaceSkeleton`, `ErrorBoundary`, `ErrorFallback` et `NotFound` existent, ce qui est au-dessus de la moyenne. Le point faible est le feedback des formulaires longs (`ProductsNew`, `SignUp`) où les erreurs de validation sont affichées mais pas toujours reliées au champ (`aria-describedby`).
- **Accessibilité** : `ProtectedRoute` et les écrans MFA utilisent correctement `role="alert"`, `aria-live`, `inputMode`, `autoComplete="one-time-code"`. Les champs de formulaire standards manquent parfois de `label` associé ; à vérifier au cas par cas dans `Settings`.

---

## 7. Tests et automatisation

**Ce qui existe :** 6 fichiers de tests SQL (`supabase/tests/`) couvrant la matrice RLS anon/vendeur A/vendeur B, les ACL des fonctions `SECURITY DEFINER`, les contraintes produit, la limite de 4 images, l'isolation Realtime, plus deux scripts Node (`storage_api.mjs`, `security_hardening_4d.mjs`) et des scripts de test de composants dans `scripts/`.

**Ce qui manque, par ordre d'impact :**

1. **Aucun test de `create_multivendor_order`** — ni prix, ni statut, ni stock, ni double soumission. C'est la fonction la plus critique du produit.
2. **La matrice RLS ne teste que des `UPDATE` neutres** (`SET order_status=order_status`, `name=name`, `is_read=is_read`) : le trou P1 sur `subtotal`/`order_id` passe donc inaperçu. Il faut des assertions négatives explicites.
3. **Aucun test des triggers premium** ni des triggers de notification de `20261209000000`.
4. **Aucun test MFA en `aal1`** : toute la suite authentifiée tourne en `aal2`.
5. **Aucune CI** : pas de `.github/workflows`. Les tests SQL exigent une base locale seedée et ne tournent jamais automatiquement. Un job `supabase db reset && psql -f supabase/tests/*.sql` sur chaque PR fermerait la plus grosse brèche de processus.
6. **Aucun test Edge Functions**, y compris `delete-account` qui touche à des données irréversibles.

---

## 8. Top 10 priorisé

| # | Priorité | Constat | Référence | Effort |
|---|---|---|---|---|
| 1 | **P1** | UPDATE vendeur non contraint sur `store_orders` (`subtotal`, `order_id`) | `supabase/migrations/20261201000000_baseline.sql#L1521-L1526` + `20261202050000#L31-L35` | 1 j |
| 2 | **P1** | Checkout sans stock, ni idempotence, ni rate limit | `supabase/migrations/20261201000000_baseline.sql#L92-L224` | 2–3 j |
| 3 | **P1** | Fichiers numériques inaccessibles à l'acheteur | `supabase/migrations/20261201000000_baseline.sql#L1409-L1436` | 1 j |
| 4 | **P1** | Pas de CI ; tests SQL et checkout non couverts | absence de `.github/workflows` | 1 j |
| 5 | **P2** | Images de brouillon publiques par défaut | `20261202000000_product_files_and_images.sql#L22-L23` | 0,5 j |
| 6 | **P2** | Policies `UPDATE`/`SELECT` trop larges (`orders`, `notifications`, `stores`, `products`) | `20261202050000#L24-L35`, `baseline#L1372`, `#L1488`, `#L1561` | 2 j |
| 7 | **P2** | `delete-account` sans AAL2 et nettoyage Storage partiel | `supabase/functions/delete-account/index.ts#L23-L80` | 0,5 j |
| 8 | **P2** | Routes enfant en absolu + routes orphelines / fichiers morts | `src/router.tsx#L205`, `#L214` | 0,5 j |
| 9 | **P3** | Bundle : CSS 179 Ko, recharts sur le chemin critique, police en double | `src/index.css`, `index.html#L8-L22` | 1 j |
| 10 | **P3** | Refetch en cascade (`useStore` ×7, `getDashboardSnapshot` ×6) + `strict` TypeScript | `src/services/dashboard.service.ts#L696`…`#L1254` | 2 j |

---

## 9. Plan d'action proposé

**Sprint 1 — mettre l'argent en sécurité (P1)**
Révoquer le `UPDATE` large sur `store_orders` et passer par une RPC de statut ; ajouter le contrôle de stock et l'idempotence au checkout ; livrer la Edge Function de téléchargement des fichiers numériques ; poser la CI `db reset + tests SQL` et écrire les tests négatifs manquants.

**Sprint 2 — verrouiller les accès (P2)**
Forcer le bucket brouillon pour les produits non publiés ; passer aux grants par colonne sur `orders`, `notifications`, `stores`, `products` ; exiger `aal2` sur `delete-account` et compléter le nettoyage ; corriger le routage et supprimer les 19 fichiers morts.

**Sprint 3 — alléger et durcir la qualité (P3)**
Découper `ProductsNew` et `dashboard.service` ; introduire un cache de requêtes ; `strict` TypeScript par étapes ; manifest PWA ; audit d'accessibilité des formulaires ; suppression du double chargement de police et des `console.*`.

---

## 10. Limites de cet audit

- Aucune connexion à la base hébergée : les policies décrites sont celles des migrations, l'état réel peut avoir dérivé (policies ajoutées à la main, triggers désactivés).
- Les tests SQL n'ont pas été exécutés (pas de stack locale, Docker indisponible).
- Aucun test de charge, aucun test d'intrusion dynamique.
- Le rendu visuel et l'ergonomie réelle n'ont pas été observés (aucun navigateur dans l'environnement) : l'appréciation UX repose sur la lecture du code et des styles, pas sur une session utilisateur.
- Le câblage effectif des webhooks `send-push` / `send-notification-email` n'a pas pu être confirmé : les triggers SQL créent bien des lignes `notifications`, mais aucune migration ne contient l'appel `pg_net` correspondant. Si aucun webhook n'existe côté dashboard Supabase, les e-mails et push ne partent jamais.
