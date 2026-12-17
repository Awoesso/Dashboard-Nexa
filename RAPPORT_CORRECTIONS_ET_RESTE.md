# Corrections appliquées & état des lieux

**Date :** 9 décembre 2026
**Contexte :** suite à l'audit ([RAPPORT_AUDIT_SAAS.md](RAPPORT_AUDIT_SAAS.md)), cette passe corrige les bugs certains, consolide le code et unifie le design sans toucher à la typographie.

> **Typographie :** la police d'origine (Geist via Google Fonts dans `index.html`) a été **rétablie telle quelle**. Aucun token de police, de couleur ou de fond du design system n'a été modifié. Les largeurs du sidebar (68 / 260 px) et son apparence d'origine (favicon, pastille d'état actif, aucun bloc ajouté en pied) sont également restaurées.

---

## 1. Ce qui a été corrigé

### 1.1 Base de données — migration `20261210000000_write_guards_and_stock.sql`

| Correction | Avant | Après |
|---|---|---|
| Montants de sous-commande | Un vendeur pouvait écrire `subtotal`, `currency`, `created_at`, `order_id` | `UPDATE` révoqué ; seul `order_status` est accordé, et un trigger refuse toute modification des champs figés |
| Contenu des notifications | Un utilisateur pouvait réécrire `title`/`message`/`metadata` | `UPDATE(is_read)` seulement, trigger de garde sur le contenu |
| Suppression de notification | **Aucune policy `DELETE`** : les boutons « supprimer » ne supprimaient rien (0 ligne, sans erreur) | Policy `notifications_recipient_delete` ajoutée |
| Compteurs produit | `sales_count` / `view_count` modifiables par le vendeur | Trigger : refusés pour `authenticated`/`anon`, libres pour le serveur |
| Limite de 4 images | Contournable en déplaçant une image (`UPDATE product_id`) | Trigger `enforce_product_images_limit_on_update` |
| Stock | Aucun décrément : survente possible | Trigger `apply_order_item_stock` : décrément atomique, refus si stock insuffisant quand `track_inventory` est actif |

**Vérifié réellement** : migration appliquée et testée sur un PostgreSQL 15 temporaire avec un schéma minimal. Résultats observés :

- `has_column_privilege` → `order_status` = vrai, `subtotal`/`order_id` = faux ; `is_read` = vrai, `message` = faux ;
- `UPDATE subtotal` et `UPDATE order_id` → rejetés (`42501`) ;
- `UPDATE message` → rejeté ; `UPDATE is_read` → accepté ;
- vente de 2 unités avec 1 en stock → rejetée, stock inchangé (1) ; vente de 1 → stock 0 ;
- `sales_count` depuis un rôle client → rejeté ;
- déplacement d'image vers un produit déjà plein → rejeté ; vers un produit vide → accepté.

Le test reproductible est dans `supabase/tests/write_guards.sql`.

### 1.2 Frontend — bugs fonctionnels

| Correction | Détail |
|---|---|
| Routes cassées | `marketplace/:productId` et `marketplace/:productId/edit` étaient déclarées en absolu : elles sortaient du `DashboardLayout` et perdaient la navigation. Repassées en relatif ([src/router.tsx](src/router.tsx)) |
| Liens de notification incohérents | La cloche, la page Notifications et le service worker menaient à trois URL différentes. Source unique : [src/lib/notificationLinks.ts](src/lib/notificationLinks.ts) |
| Recherche du sidebar décorative | Le champ ne faisait rien. Il filtre maintenant les entrées de navigation, avec état « aucun résultat » |
| Libellés anglais dans une UI française | « Unable to load products », « Delete all », « Cancel », « Loading dashboard » → traduits |
| Bouton sans effet | Le bouton « Filtrer » de `NotificationCenter` n'a pas de handler : signalé dans le reste à faire (§3) |

### 1.3 Nom de l'application centralisé

Le nom était écrit en dur dans une quinzaine de fichiers (header public, footer, éditeur de boutique, inscription, connexion, 404, libellés MFA, canaux Realtime).

- Source unique : [src/lib/appConfig.ts](src/lib/appConfig.ts), alimentée par `VITE_APP_NAME` (facultatif, défaut `VendorShell`).
- Tous les affichages passent par `APP_NAME` ; changer le nom = changer une variable, sans toucher au code.
- `APP_SLUG` est dérivé automatiquement pour les identifiants de stockage local et le préfixe de sous-domaine affiché.

Pour changer de nom :

```bash
# .env.local
VITE_APP_NAME=MonNouveauNom
VITE_APP_URL=https://mon-nouveau-domaine.tld
```

### 1.4 SEO

| Ajout | Fichier |
|---|---|
| Titre, description, canonical, Open Graph, Twitter Card par route | [src/lib/seo.ts](src/lib/seo.ts) |
| JSON-LD `Organization` + `WebSite` | `src/lib/seo.ts` |
| `noindex, nofollow` automatique sur `/dashboard`, `/editeur`, `/reset-password`, `/forgot-password` | `src/lib/seo.ts` |
| Balises par défaut dans le HTML d'entrée | [index.html](index.html) |
| `robots.txt` avec exclusion de l'espace marchand | [public/robots.txt](public/robots.txt) |
| `sitemap.xml` | [public/sitemap.xml](public/sitemap.xml) |
| Manifeste PWA + icône + `theme-color` | [public/manifest.webmanifest](public/manifest.webmanifest) |
| Fallback `<noscript>` explicite | `index.html` |

Le titre et la description sont mis à jour à chaque navigation (y compris `pushState` / `popstate`), donc un partage de lien sur `/signup` affiche bien les métadonnées de cette page.

**Limite importante :** l'application est une SPA. Google exécute le JS, mais les robots sociaux (WhatsApp, LinkedIn, Slack) lisent le HTML brut et verront toujours les métadonnées génériques de `index.html`. Pour un SEO social parfait, il faudra du rendu serveur ou des métadonnées injectées à la volée (voir §3).

### 1.5 Consolidation du code

- **Suppression de 19 fichiers jamais importés** (~2 500 lignes) : `App.tsx`, `App.css`, doublon `Pages/dashboard/MarketplaceList.tsx`, `MarketplaceFilters/Grid/Pagination/Skeleton`, `StoreSettings.tsx`, `DropdownMenu.tsx`, `csrf.ts`, `ProfileInformation.tsx` (orphelin), `dashboardConfig.ts`, `activitiesData.ts`, `types/order.types.ts`, `types/stats.types.ts`, tout `utils/stats/*`.

  > **À lire :** ces fichiers n'étaient référencés par aucun import, mais le dossier n'est pas un dépôt Git : la suppression n'est pas annulable localement. La sauvegarde du tour précédent les contient encore. Si l'un d'eux doit revenir, le plus simple est de restaurer la version précédente du projet, ou de me demander de reconstruire l'écran concerné (voir §5).
- **Sidebar dédupliqué** : desktop et mobile utilisaient deux arbres JSX quasi identiques (~350 lignes dupliquées). Une seule liste de navigation, un seul rendu ([src/components/layout/Sidebar.tsx](src/components/layout/Sidebar.tsx)).
- **Cohérence du sidebar** : largeurs et apparence d'origine conservées, contrastes basés uniquement sur les tokens `--vs-*`, état actif et focus visibles, libellés français, `aria-label` lorsque la barre est repliée.

### 1.6 Vérifications exécutées

| Contrôle | Résultat |
|---|---|
| `tsc --noEmit` | OK |
| `eslint src` | OK, aucun avertissement |
| `vite build` | OK |
| Migration SQL sur Postgres 15 temporaire | OK, tous les guards se comportent comme prévu |
| Serveur de développement | HTTP 200 sur `/`, `/robots.txt`, `/manifest.webmanifest` |

---

## 2. Ce qui reste à faire — bugs connus

| # | Sévérité | Problème | Où |
|---|---|---|---|
| 1 | Élevé | **Fichiers numériques payés inaccessibles** : aucune policy de lecture pour l'acheteur sur `product_files` ni sur le bucket `product-files`. Un produit digital vendu ne peut pas être livré. | `supabase/migrations/20261201000000_baseline.sql` (policies `product_files_*`) |
| 2 | Élevé | **Checkout sans idempotence ni rate limiting** : le stock est désormais protégé, mais un double clic ou un retry réseau crée deux commandes, et `anon` peut appeler la RPC en boucle. | `create_multivendor_order`, `baseline#L92-L224` |
| 3 | Élevé | **Pas de CI** : les tests SQL (dont le nouveau `write_guards.sql`) ne tournent que manuellement. | absence de `.github/workflows` |
| 4 | Moyen | **Images de brouillon publiques par défaut** : `product_images.storage_bucket` vaut `product-covers` (bucket public), donc une photo de produit non publié reste accessible par URL. | `20261202000000_product_files_and_images.sql#L22-L23` |
| 5 | Moyen | **`delete-account` sans AAL2** et nettoyage Storage partiel (avatars seulement) : les images et fichiers produits restent orphelins. | `supabase/functions/delete-account/index.ts#L23-L80` |
| 6 | Moyen | **Vendeur lisant toute la ligne `orders`** : la vue `vendor_orders` minimise les colonnes, mais l'API REST les expose toutes (`total_amount`, `customer_user_id`). | `20261202050000_privileges_and_onboarding.sql#L24-L29` |
| 7 | Moyen | **Bouton « Filtrer » sans action** dans le centre de notifications : annoncé aux lecteurs d'écran, ne fait rien. | `src/components/Notifications/NotificationCenter.tsx#L273-L279` |
| 8 | Moyen | **Contournement du premium** : `store_settings.template` et `accent_color` ne sont pas couverts par `guard_store_premium_settings`. | `baseline#L349-L383` |
| 9 | Moyen | **`store_template_assignments` inaccessible** : policy présente, `GRANT SELECT` absent. | `20261202050000#L24-L29` |
| 10 | Moyen | **Storefront public sans thème** : aucune policy `SELECT` anon sur `store_settings`. | `baseline#L1529-L1550` |
| 11 | Moyen | **`ai_usage` non inscriptible** par le client : aucune policy `INSERT`, donc l'usage IA ne peut pas être journalisé. | `baseline#L1312-L1319` |
| 12 | Moyen | **Webhooks non câblés** : les triggers créent les lignes `notifications`, mais aucune migration ne contient l'appel `pg_net` vers `send-push` / `send-notification-email`. Si rien n'est configuré dans le dashboard Supabase, e-mails et push ne partent jamais. | `supabase/migrations/` |
| 13 | Faible | **`strict` TypeScript désactivé** : `strictNullChecks` et `noUncheckedIndexedAccess` absents. | `tsconfig.app.json` |
| 14 | Faible | **~60 `console.*`**, dont certains en production. | `src/**` |
| 15 | Faible | **CORS `*` et `site_url` localhost** dans la config Supabase. | `supabase/config.toml#L13-L19` |
| 16 | Faible | **Pas de plafond d'abonnements push** par utilisateur : amplification possible à chaque notification. | `send-push/index.ts#L217-L264` |
| 17 | Faible | **Devise codée en dur `'XOF'`** dans le checkout, alors que `stores.currency` existe. | `baseline#L136`, `#L210` |
| 18 | Faible | **Variantes non validées** : `selected_variant` inséré sans vérifier `products.options`, prix de variante ignoré. | `baseline#L196` |
| 19 | Faible | **`stores_public_read` expose `owner_id`** des boutiques actives. | `baseline#L1573` |
| 20 | Faible | **`rls_auto_enable` n'échoue pas** si l'activation RLS rate, et les privilèges par défaut des futures tables restent `ALL`. | `baseline#L545-L570`, `#L2046-L2049` |

---

## 3. Ce qui manque — produit et technique

### Sécurité / conformité
- **Réauthentification avant suppression de compte** (exiger `aal2` ou une saisie de mot de passe).
- **Nettoyage complet des données** : objets `product-covers`, `product-covers-draft`, `product-files`, et sort des commandes/boutiques archivées. La promesse de l'e-mail de suppression n'est pas tenue aujourd'hui.
- **Politique de rétention** écrite (durée de conservation des commandes, des journaux, des fichiers).
- **Export des données** pour l'utilisateur (portabilité RGPD).
- **Rotation des secrets** documentée (`RESEND_WEBHOOK_SECRET`, `PUSH_WEBHOOK_SECRET`, VAPID).

### Fiabilité
- **CI** : `supabase db reset` + exécution des 8 fichiers de tests SQL + `tsc` + `eslint` + `build` sur chaque PR.
- **Tests manquants** : checkout (`create_multivendor_order`), triggers de notification (`20261209000000`), MFA en `aal1`, Edge Functions, concurrence (deux checkouts simultanés).
- **Idempotence du checkout** : clé fournie par le client + contrainte unique.
- **Rate limiting** côté Edge ou Postgres : `src/lib/rateLimiting.ts` reste un garde local anti-abus (connexion, inscription, renvoi d'e-mail) utile contre les double-clics, mais il est contournable et ne remplace pas une limite serveur.

### Performance / architecture
- **Cache de requêtes** : `useStore()` est instancié dans 7 pages sans partage ; `getDashboardSnapshot` est appelé 6 fois. Un cache (TanStack Query ou un contexte) diviserait les appels par 3 à 6.
- **Découpage** : `productsService.ts` (1 433 lignes), `dashboard.service.ts` (1 592), `ProductsNew.tsx` (1 256) restent monolithiques.
- **CSS 179 Ko** : audit de couverture Tailwind et déduplication des tokens `--vs-*` / shadcn.
- **`Dashboard`** charge déjà `DashChart` en lazy : bon point, à étendre à `FinancePage`.
- **`strict` TypeScript** par étapes, en commençant par `strictNullChecks`.

### SEO / acquisition
- **Rendu serveur ou prérendu** des pages publiques (`/`, `/signup`) pour les robots sociaux et un premier affichage plus rapide.
- **Pages publiques de boutique** (`/boutique/:slug`) indexables : aujourd'hui tout le storefront vit derrière `/editeur` authentifié, donc aucun catalogue n'est référençable.
- **Données structurées produit** (`Product`, `Offer`, `BreadcrumbList`) sur les futures pages publiques.
- **Pages légales** (CGU, confidentialité, mentions) : absentes, alors que le service collecte des données clients.
- **`favicon.ico`** et jeu d'icônes PWA 192/512 px : le manifeste ne référence qu'un PNG unique.

### Design / cohérence
- **Registre de composants** : `Button`, `Skeleton`, `PhoneNumberInput` existent, mais plusieurs pages réimplémentent leurs boutons à la main ; à converger.
- **Palette sémantique** : 846 déclarations `--vs-*` pour un fichier de 59 Ko ; un audit des doublons (`--vs-color-*` vs `--sidebar*` shadcn) éviterait les dérives.
- **États de formulaire** : associer systématiquement `aria-describedby` aux messages d'erreur dans `ProductsNew` et `SignUp`.
- **Contrastes** : `--vs-color-text-muted` sur fond blanc est proche du seuil AA pour du petit texte ; à vérifier au rendu.
- **Typographie** : laissée strictement inchangée, comme demandé. Aucun token de police modifié.

---

## 4. Comment appliquer la correction base de données

La migration n'est pas encore appliquée sur le projet hébergé. En local :

```bash
npx supabase db reset          # rejoue baseline + migrations, détruit les données locales
psql "$LOCAL_DB_URL" -f supabase/tests/write_guards.sql
```

Sur le projet hébergé, via le processus de release habituel (staging d'abord, voir `README.md`). **Ne pas** lancer `db reset` contre staging ou production.

Le frontend est déjà compatible : il n'écrit que `order_status` sur `store_orders` ([src/services/orders.service.ts](src/services/orders.service.ts)) et `is_read` sur `notifications` ([src/services/notifications.service.ts](src/services/notifications.service.ts)).

---

## 5. Décisions à valider

1. **Page profil supprimée.** `ProfileInformation.tsx` (1 980 lignes) n'était monté dans aucun onglet et dupliquait l'avatar et les champs de `GeneralSettings.tsx`. Il a donc été retiré. Si l'écran « Profil » complet (bio, téléphone, préférences de notification avancées) doit exister, il faut le réintégrer comme quatrième onglet de `Settings` — dites-moi si je le reconstruis proprement cette fois, avec les mêmes champs.
2. **Nom par défaut.** Sans `VITE_APP_NAME`, l'application reste « VendorShell » et affichera ce nom partout. Dès que le nom est choisi, une seule variable suffit.
3. **Domaine SEO.** `VITE_APP_URL` et les valeurs de `robots.txt` / `sitemap.xml` pointent sur `https://vendorshell.app`. À remplacer par le domaine réel avant mise en ligne (la valeur est aussi utilisée pour `canonical` et Open Graph).

---

## 6. Optimisations pour connexions lentes

| Gain | Détail | Effet |
|---|---|---|
| **Recharts retiré du chemin critique** | `clsx` était rangé dans le chunk `charts-vendor` ; l'entrée importait donc tout recharts. Nouveau groupe `ui-vendor` prioritaire dans [vite.config.ts](vite.config.ts) | **−90 Ko gzip** sur chaque premier chargement (352 Ko bruts) |
| **Reconnexion TLS anticipée** | `<link rel="preconnect">` vers `VITE_SUPABASE_URL` dans [index.html](index.html) | Une poignée de main TLS en moins avant la première requête (gain net en 3G/4G) |
| **Cache HTTP immuable** | [public/_headers](public/_headers) : `/assets/*` un an, images un mois, `sw.js` et `index.html` revalidés | Deuxième visite : presque plus rien à télécharger |
| **Service worker de cache** | [public/sw.js](public/sw.js) : assets hachés en cache-first, pages en network-first avec repli après 4 s, images en stale-while-revalidate, purge des anciens caches | Navigation instantanée et mode dégradé hors ligne |
| **Enregistrement différé du SW** | [registerServiceWorker.ts](src/lib/registerServiceWorker.ts) : uniquement en production, après `load` et pendant l'inactivité | Ne concurrence plus les ressources critiques ; plus de cache parasite en développement |
| **Images différées** | `loading="lazy" decoding="async"` sur les vignettes produits et la galerie | Les images hors écran ne sont plus téléchargées d'emblée |

**Poids du premier chargement** (gzip, mesuré sur le build) : **182 Ko** au lieu de ~272 Ko.

| Ressource | Gzip |
|---|---:|
| `react-vendor` | 86 Ko |
| `supabase-vendor` | 53 Ko |
| CSS | 24 Ko |
| `ui-vendor` | 16 Ko |
| `icons-vendor` | 6 Ko |
| entrée + runtime + HTML | 2 Ko |

Le graphique (`DashChart` + `charts-vendor`, ~100 Ko gzip) n'est plus chargé que sur le tableau de bord et les finances, à la demande.

**Prochain levier, non fait :** `supabase-vendor` (53 Ko gzip) reste dans le chemin critique parce que `Authcontext`, `ProfileProvider` et `ProtectedRoute` importent le client statiquement. Le sortir demanderait de rendre ces trois modules asynchrones, avec un risque de flash « non connecté » sur la page publique. Non réalisé sans votre accord.

**Non fait volontairement :** la double source de police (Google Fonts dans `index.html` + `@fontsource-variable/geist` dans `index.css`) représente un téléchargement redondant. Vous avez demandé de ne pas toucher à la typographie : je n'y ai pas touché. Si vous validez, supprimer les liens Google Fonts garde exactement la même police (Geist, auto-hébergée) et économise une requête tierce.

---

## 7. Page Finances (remplace le lien mort `/dashboard/finance`)

**Requêtes.** Une seule RPC, `finance_overview(p_store_id, p_days)`, répond aux six sections en un aller-retour : KPI du mois + comparaison M-1, série journalière (7/30/90 j), top 5 par revenu et par marge, répartition des canaux, 30 dernières transactions, panneau d'alertes. Les tableaux renvoyés sont bornés (5 ou 30 lignes), tout le calcul est en SQL.

**Sécurité.** `SECURITY DEFINER` avec `search_path = ''`, refus si `owns_store(p_store_id)` est faux (`42501`) ou si l'exigence MFA échoue. `REVOKE ALL` puis `GRANT EXECUTE` au seul rôle `authenticated` pour les RPC financières. `product_costs` est séparée de `products`, sous RLS propriétaire et garde MFA ; `store_product_views` n'a aucune policy et ne conserve aucun identifiant visiteur ni en-tête réseau.

**Définition de l'encaissement.** `finance_is_collected()` : commande livrée ou paiement `paid`, et jamais `cancelled`/`returned`. C'est la seule définition utilisée pour les revenus ; le CA affiché est présenté séparément avec l'attente et les annulations.

**Index ajoutés.** `store_orders(store_id, created_at DESC)`, `order_items(store_id, order_id)`, `order_items(product_id, store_id)`, index partiel `products(store_id, stock_quantity) WHERE status='published'`. Chacun couvre un filtre ou un tri réel des agrégats.

**Deux données qui n'existaient pas.** `product_costs` (coût d'achat unitaire, nullable) rend la marge calculable ; sans coût, le produit est exclu du classement marge et l'interface propose la saisie. La marge utilise le coût actuel, pas un coût historique. `store_product_views` compte les vues par produit et par heure (maximum 200 par heure, purge après 120 jours), sans visitor key, adresse IP ni en-tête ; tant qu'aucune vitrine ne l'alimente, la carte affiche « — » au lieu d'un chiffre inventé.

**Bundle.** `FinancePage` pèse 10 Ko gzip, `FinanceRevenueChart` 1 Ko, et recharts (103 Ko gzip) reste dans `charts-vendor`, absent du chunk d'entrée. Premier chargement inchangé : 182 Ko gzip.

**Non vérifié.** Le rendu visuel réel : aucun binaire de navigateur n'est installé dans l'espace de travail, et la page exige une session authentifiée. Le SQL a été exécuté sur un Postgres jetable avec des données de test ; typecheck, ESLint et build passent.
