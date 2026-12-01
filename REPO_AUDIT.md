# Audit complet du dépôt VendorShell

Date de l’audit : 2026-12-01. Branche observée : `chore/migrations-reset`.

## Périmètre et méthode

- **213 chemins de fichiers** inventoriés hors `node_modules/`, `dist/`, `.git/` et du contenu de `.env.local`; le dépôt contient **138 fichiers source** sous `src/` et `supabase/functions/`.
- Le comptage textuel donne environ **52 020 lignes**; les fichiers binaires (`.png`, `.webp`) sont exclus du total de lignes. Les compteurs de lignes de fichiers générés/binaire ne sont pas une mesure de LOC.
- **Non lus** : contenu de `.env.local`, contenu des artefacts Supabase temporaires, `node_modules/`, `dist/` et `.git/`. Les noms des fichiers sous `supabase/.temp/` ont été relevés; seul le compte de lignes du fichier `docker.env` a été obtenu, sans analyse ni affichage de valeur.
- Les données de schéma/ACL décrites comme « exécution locale » proviennent de requêtes `SELECT` à la base locale déjà démarrée. Aucun accès distant, `db push`, `repair`, `reset` ou commande `--linked` n’a été utilisé pendant cet audit.
- **Constaté dans le code** désigne la lecture statique; **constaté à l’exécution locale** désigne un résultat réellement vérifié; **supposé/déduit** désigne une conséquence plausible qui n’a pas été reproduite dans le navigateur ou en production.
- `npx tsc --noEmit` et `npm run lint` ont été lancés. Aucun build n’a été lancé : Vite écrit `bundle-analysis.html`, qui est suivi par Git.

## 1. Résumé (9 lignes)

- Architecture — **5/10** : hooks et services existent, mais de très grands modules, quelques accès Supabase dans les pages et une route d’application inutilisée compliquent les changements.
- Qualité — **4/10** : ESLint passe, mais le contrôle TypeScript explicite de l’application relève 36 diagnostics et plusieurs modules vides/désaffectés subsistent.
- Sécurité — **5/10** : RLS et fonctions serveur structurent l’accès, mais la lecture directe de commandes révèle des données globales de commande et le nettoyage de suppression est incomplet.
- Base de données — **3/10** : le schéma local actif omet plusieurs colonnes produit et une vue lue par le frontend; les migrations correspondantes sont archivées.
- Performance mobile — **6/10** : routes différées et image héro raisonnable; les dépendances chart/icônes sont lourdes, l’image lazy loading est rare et l’application n’a pas de cache hors ligne.
- Tests — **4/10** : scripts locaux ciblent Auth, RLS, Storage et migrations, mais aucun runner de tests UI/unitaire ni parcours de paiement complet n’est configuré.
- UX — **5/10** : plusieurs pages ont des états d’erreur/chargement, mais la progression de confirmation email dépend d’un template OTP et le parcours de vente n’est pas raccordé.
- **Défauts prioritaires** : schéma/code produits incohérents, accès `orders` trop large, inventaire annoncé mais non présent dans le schéma actif, et risque de copie orpheline d’image publique.
- Audit en lecture seule; aucun fichier source, migration ou configuration existante n’a été modifié.

## 2. Statistiques et arborescence

### 2.1 Compteurs par dossier

Compteurs de fichiers **directement dans le dossier** (pas récursifs); les lignes incluent les textes générés. Les binaires ne sont pas des LOC.

| Dossier | Fichiers | Lignes |
|---|---:|---:|
| `.` | 12 | 10 194 |
| `docs/` | 9 | 1 169 |
| `public/` | 4 | 519 |
| `src/` | 6 | 845 |
| `src/Context/` | 5 | 753 |
| `src/Pages/` | 2 | 148 |
| `src/Pages/StoreEditor/` | 1 | 326 |
| `src/Pages/auth/` | 5 | 1 470 |
| `src/Pages/dashboard/` | 12 | 2 012 |
| `src/Pages/dashboard/data/` | 4 | 216 |
| `src/Pages/home/` | 7 | 397 |
| `src/Pages/leaderboard/` | 5 | 1 871 |
| `src/Pages/marketplace/` | 14 | 3 188 |
| `src/Pages/products/` | 13 | 5 316 |
| `src/Pages/settings/` | 8 | 3 938 |
| `src/Pages/store/` | 2 | 84 |
| `src/components/` | 2 | 217 |
| `src/components/Notifications/` | 1 | 354 |
| `src/components/layout/` | 2 | 1 156 |
| `src/components/routing/` | 2 | 108 |
| `src/components/store/` | 6 | 311 |
| `src/components/ui/` | 3 | 136 |
| `src/data/` | 1 | 35 |
| `src/hooks/` | 5 | 1 626 |
| `src/layouts/` | 1 | 169 |
| `src/lib/` | 6 | 439 |
| `src/services/` | 9 | 4 305 |
| `src/types/` | 5 | 595 |
| `src/utils/stats/` | 6 | 0 |
| `src/views/` | 1 | 27 |
| `supabase/` | 4 | 2 297 |
| `supabase/.branches/` | 1 | 1 |
| `supabase/.temp/` | 9 | 9 |
| `supabase/.temp/start-secrets/supabase_edge_runtime_Dashboard-Nexa/` | 1 | 10 |
| `supabase/diagnostics/` | 1 | 125 |
| `supabase/functions/delete-account/` | 1 | 114 |
| `supabase/functions/send-notification-email/` | 1 | 114 |
| `supabase/functions/send-push/` | 1 | 303 |
| `supabase/functions/serve-product-image/` | 1 | 284 |
| `supabase/migrations/` | 12 | 2 531 |
| `supabase/migrations_archive/` | 14 | 2 680 |
| `supabase/proposals/` | 1 | 391 |
| `supabase/tests/` | 7 | 1 657 |

### 2.2 Compteurs par type

| Type | Fichiers | Lignes textuelles |
|---|---:|---:|
| `.tsx` | 92 | 21 850 |
| `.ts` | 44 | 8 444 |
| `.sql` | 32 | 8 277 |
| `.md` | 14 | 1 777 |
| `.json` | 6 | 4 306 |
| `.css` | 3 | 608 |
| `.mjs` | 3 | 1 210 |
| `.html` | 2 | 5 333 |
| `.js` | 2 | 120 |
| `.toml` | 1 | 32 |
| `.svg` | 1 | 1 |
| `docker.env` (sous `.temp`) | 1 | 10 |
| dotfile (`.gitignore`) | 1 | 43 |
| sans extension | 9 | 9 |
| `.png`, `.webp` binaires | 2 | non pertinent |

### 2.3 Arborescence des fichiers non-source

Les fichiers `src/` et `supabase/functions/` sont inventoriés dans le catalogue complet de la section 3.

```text
.
├── .gitignore
├── README.md
├── SECURITY_AND_CODE_ANALYSIS.md
├── bundle-analysis.html
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── docs/
│   ├── AUTH_CHECKLIST_NOUVEAU_PROJET.md
│   ├── BASELINE_SECURITY_REVIEW.md
│   ├── DELETE_ACCOUNT_REMOTE_COMPARISON.md
│   ├── PRODUCTION_BASELINE_AUDIT.md
│   ├── STORAGE_MIGRATION_PLAN.md
│   ├── STORAGE_PHASE1_CORRECTION_PLAN.md
│   ├── STORAGE_SECURITY_AUDIT.md
│   ├── STORAGE_SECURITY_TEST_PLAN.md
│   └── STORAGE_TARGET_ARCHITECTURE.md
├── public/
│   ├── Burger.svg
│   ├── HeroImage.webp
│   ├── favicon.png
│   └── sw.js
└── supabase/
    ├── baseline_prod_schema.sql
    ├── config.toml
    ├── production_inventory_readonly.sql
    ├── seed.sql
    ├── .branches/_current_branch
    ├── .temp/ (9 fichiers locaux, contenu non audité)
    ├── diagnostics/PHASE1_LOCAL_COMPARISON.md
    ├── migrations/ (12 migrations actives, listées en 8.1)
    ├── migrations_archive/ (13 SQL historiques + README.md)
    ├── proposals/storage_security_forward.sql
    └── tests/
        ├── README.md
        ├── auth_local.mjs
        ├── local_migration_test.sql
        ├── public_rls_matrix.sql
        ├── security_hardening_4d.mjs
        ├── security_hardening_4d.sql
        └── storage_api.mjs
```

Le seul manifeste public est absent : `public/` ne contient ni `manifest.json` ni `site.webmanifest`.

## 3. Catalogue des sources (`src/` et Edge Functions)

Rôle synthétique, taille `wc -l`, date du dernier commit contenant le fichier. `uncommitted` signifie que Git ne dispose pas encore d’une date historique pour ce fichier dans l’état observé.

### Racine `src/`, contextes et pages

| Fichier | Rôle | Lignes | Dernière modification Git |
|---|---|---:|---|
| [src/App.css](src/App.css) | Styles applicatifs historiques | 184 | 2026-08-19 |
| [src/App.tsx](src/App.tsx) | Ancien composant racine, retourne `null` | 10 | 2026-09-01 |
| [src/index.css](src/index.css) | Styles globaux/Tailwind | 358 | 2026-11-29 |
| [src/main.tsx](src/main.tsx) | Point d’entrée React, providers et router | 26 | 2026-10-06 |
| [src/routePages.tsx](src/routePages.tsx) | Exports des pages lazy et fallback route | 24 | 2026-11-29 |
| [src/router.tsx](src/router.tsx) | Routes, protections et layouts | 240 | 2026-11-29 |
| [src/Context/Authcontext.tsx](src/Context/Authcontext.tsx) | Auth, session et opérations GoTrue | 414 | 2026-10-25 |
| [src/Context/ProfileContext.tsx](src/Context/ProfileContext.tsx) | Chargement et partage du profil | 108 | 2026-10-22 |
| [src/Context/StoreCartContext.tsx](src/Context/StoreCartContext.tsx) | Panier local React | 54 | 2026-10-23 |
| [src/Context/StoreContext.tsx](src/Context/StoreContext.tsx) | État de boutique et édition | 161 | 2026-10-23 |
| [src/Context/useProfile.ts](src/Context/useProfile.ts) | Hook du contexte profil | 14 | 2026-09-02 |
| [src/Pages/ErrorFallback.tsx](src/Pages/ErrorFallback.tsx) | Error boundary de route | 85 | 2026-10-25 |
| [src/Pages/NotFound.tsx](src/Pages/NotFound.tsx) | Page 404 | 62 | 2026-11-22 |
| [src/Pages/StoreEditor/StoreEditorPage.tsx](src/Pages/StoreEditor/StoreEditorPage.tsx) | Éditeur/aperçu de boutique | 326 | 2026-11-22 |

### Authentification et tableau de bord

| Fichier | Rôle | Lignes | Dernière modification Git |
|---|---|---:|---|
| [src/Pages/auth/AuthFeedback.tsx](src/Pages/auth/AuthFeedback.tsx) | Présentation des messages auth | 54 | 2026-10-23 |
| [src/Pages/auth/ForgotPassword.tsx](src/Pages/auth/ForgotPassword.tsx) | Demande de récupération mot de passe | 63 | 2026-10-25 |
| [src/Pages/auth/ResetPassword.tsx](src/Pages/auth/ResetPassword.tsx) | Réinitialisation avec session recovery | 80 | 2026-10-23 |
| [src/Pages/auth/SignIn.tsx](src/Pages/auth/SignIn.tsx) | Connexion et Google OAuth | 461 | 2026-11-29 |
| [src/Pages/auth/SignUp.tsx](src/Pages/auth/SignUp.tsx) | Inscription et confirmation OTP | 810 | 2026-11-29 |
| [src/Pages/dashboard/DOCPERFORMANCE.tsx](src/Pages/dashboard/DOCPERFORMANCE.tsx) | Widget documents/performance | 223 | 2026-11-30 |
| [src/Pages/dashboard/DahWallet.tsx](src/Pages/dashboard/DahWallet.tsx) | Résumé de portefeuille | 305 | 2026-10-25 |
| [src/Pages/dashboard/DashChart.tsx](src/Pages/dashboard/DashChart.tsx) | Graphiques de ventes | 404 | 2026-10-25 |
| [src/Pages/dashboard/Dashboard.tsx](src/Pages/dashboard/Dashboard.tsx) | Vue d’accueil du dashboard | 324 | 2026-10-25 |
| [src/Pages/dashboard/FinancePage.tsx](src/Pages/dashboard/FinancePage.tsx) | Page finance | 15 | 2026-11-29 |
| [src/Pages/dashboard/GlobalStatCard.tsx](src/Pages/dashboard/GlobalStatCard.tsx) | Carte statistique | 73 | 2026-10-25 |
| [src/Pages/dashboard/HelpPage.tsx](src/Pages/dashboard/HelpPage.tsx) | Aide statique | 56 | 2026-11-29 |
| [src/Pages/dashboard/MarketplaceList.tsx](src/Pages/dashboard/MarketplaceList.tsx) | Liste marketplace alternative | 96 | 2026-10-25 |
| [src/Pages/dashboard/NotificationsPage.tsx](src/Pages/dashboard/NotificationsPage.tsx) | Liste et actions de notifications | 129 | 2026-11-29 |
| [src/Pages/dashboard/RecentActivities.tsx](src/Pages/dashboard/RecentActivities.tsx) | Activités récentes | 264 | 2026-10-25 |
| [src/Pages/dashboard/StatCard.tsx](src/Pages/dashboard/StatCard.tsx) | Carte de statistique | 92 | 2026-10-23 |
| [src/Pages/dashboard/dashboard.types.ts](src/Pages/dashboard/dashboard.types.ts) | Types du dashboard | 22 | 2026-08-30 |
| [src/Pages/dashboard/data/activitiesData.ts](src/Pages/dashboard/data/activitiesData.ts) | Fixtures d’activités | 43 | 2026-08-30 |
| [src/Pages/dashboard/data/chartData.ts](src/Pages/dashboard/data/chartData.ts) | Fixtures de graphiques | 67 | 2026-09-02 |
| [src/Pages/dashboard/data/dashboardConfig.ts](src/Pages/dashboard/data/dashboardConfig.ts) | Configuration dashboard | 48 | 2026-10-25 |
| [src/Pages/dashboard/data/documentsData.ts](src/Pages/dashboard/data/documentsData.ts) | Données documents | 55 | 2026-09-01 |

### Accueil, commandes, marketplace et produits

| Fichier | Rôle | Lignes | Dernière modification Git |
|---|---|---:|---|
| [src/Pages/home/Btncomponents.tsx](src/Pages/home/Btncomponents.tsx) | Boutons marketing | 25 | 2026-11-29 |
| [src/Pages/home/PublicCadreService.tsx](src/Pages/home/PublicCadreService.tsx) | Présentation des services | 74 | 2026-11-29 |
| [src/Pages/home/PublicFooter.tsx](src/Pages/home/PublicFooter.tsx) | Pied de page public | 8 | 2026-11-22 |
| [src/Pages/home/PublicHeader.tsx](src/Pages/home/PublicHeader.tsx) | En-tête public/nav | 163 | 2026-11-29 |
| [src/Pages/home/PublicHero.tsx](src/Pages/home/PublicHero.tsx) | Hero public | 35 | 2026-11-29 |
| [src/Pages/home/PublicHome.css](src/Pages/home/PublicHome.css) | Styles accueil public | 65 | 2026-11-29 |
| [src/Pages/home/PublicHome.tsx](src/Pages/home/PublicHome.tsx) | Page d’accueil marketing | 22 | 2026-10-25 |
| [src/Pages/leaderboard/Leaderboard.tsx](src/Pages/leaderboard/Leaderboard.tsx) | Synthèse commandes | 31 | 2026-10-22 |
| [src/Pages/leaderboard/LeaderboardHeader.tsx](src/Pages/leaderboard/LeaderboardHeader.tsx) | En-tête commandes | 16 | 2026-10-25 |
| [src/Pages/leaderboard/LeaderboardOrders.tsx](src/Pages/leaderboard/LeaderboardOrders.tsx) | Liste/contrôles commandes | 485 | 2026-11-14 |
| [src/Pages/leaderboard/LeaderboardStatcard.tsx](src/Pages/leaderboard/LeaderboardStatcard.tsx) | Statistiques commandes | 467 | 2026-10-22 |
| [src/Pages/leaderboard/OrderPage.tsx](src/Pages/leaderboard/OrderPage.tsx) | Détail et mise à jour commande | 867 | 2026-11-14 |
| [src/Pages/marketplace/Marketplace.tsx](src/Pages/marketplace/Marketplace.tsx) | Page catalogue marketplace | 393 | 2026-11-29 |
| [src/Pages/marketplace/MarketplaceEmptyState.tsx](src/Pages/marketplace/MarketplaceEmptyState.tsx) | État sans résultats | 126 | 2026-10-25 |
| [src/Pages/marketplace/MarketplaceErrorState.tsx](src/Pages/marketplace/MarketplaceErrorState.tsx) | État d’erreur catalogue | 113 | 2026-10-25 |
| [src/Pages/marketplace/MarketplaceFilters.tsx](src/Pages/marketplace/MarketplaceFilters.tsx) | Filtres catalogue | 291 | 2026-10-25 |
| [src/Pages/marketplace/MarketplaceGrid.tsx](src/Pages/marketplace/MarketplaceGrid.tsx) | Grille alternative de produits | 39 | 2026-09-07 |
| [src/Pages/marketplace/MarketplaceHeader.tsx](src/Pages/marketplace/MarketplaceHeader.tsx) | En-tête marketplace | 61 | 2026-10-25 |
| [src/Pages/marketplace/MarketplaceList.tsx](src/Pages/marketplace/MarketplaceList.tsx) | Liste catalogue réutilisée | 186 | 2026-10-25 |
| [src/Pages/marketplace/MarketplacePagination.tsx](src/Pages/marketplace/MarketplacePagination.tsx) | Fichier vide | 0 | 2026-09-05 |
| [src/Pages/marketplace/MarketplaceProductDetails.tsx](src/Pages/marketplace/MarketplaceProductDetails.tsx) | Détail produit public/protégé | 419 | 2026-11-29 |
| [src/Pages/marketplace/MarketplaceSkeleton.tsx](src/Pages/marketplace/MarketplaceSkeleton.tsx) | Skeleton catalogue | 80 | 2026-09-07 |
| [src/Pages/marketplace/MarketplaceToolbar.tsx](src/Pages/marketplace/MarketplaceToolbar.tsx) | Barre outils catalogue | 210 | 2026-10-25 |
| [src/Pages/marketplace/ProductDeleteModal.tsx](src/Pages/marketplace/ProductDeleteModal.tsx) | Confirmation suppression produit | 292 | 2026-10-25 |
| [src/Pages/marketplace/ProductRow.tsx](src/Pages/marketplace/ProductRow.tsx) | Ligne/carte produit vendeur | 636 | 2026-10-25 |
| [src/Pages/marketplace/marketplace.service.ts](src/Pages/marketplace/marketplace.service.ts) | Requêtes catalogue/ventes | 330 | 2026-11-29 |
| [src/Pages/products/DigitalFileUpload.tsx](src/Pages/products/DigitalFileUpload.tsx) | Contrôle d’upload numérique | 291 | 2026-11-29 |
| [src/Pages/products/ProductActions.tsx](src/Pages/products/ProductActions.tsx) | Actions produit | 98 | 2026-11-14 |
| [src/Pages/products/ProductDetails.tsx](src/Pages/products/ProductDetails.tsx) | Formulaire descriptif produit | 526 | 2026-10-25 |
| [src/Pages/products/ProductHeader.tsx](src/Pages/products/ProductHeader.tsx) | En-tête formulaire produit | 142 | 2026-11-14 |
| [src/Pages/products/ProductImages.tsx](src/Pages/products/ProductImages.tsx) | Upload et tri images | 401 | 2026-11-29 |
| [src/Pages/products/ProductInventory.tsx](src/Pages/products/ProductInventory.tsx) | Formulaire de stock | 385 | 2026-11-14 |
| [src/Pages/products/ProductOptions.tsx](src/Pages/products/ProductOptions.tsx) | Options/variantes | 365 | 2026-10-25 |
| [src/Pages/products/ProductPreview.tsx](src/Pages/products/ProductPreview.tsx) | Prévisualisation produit | 606 | 2026-10-25 |
| [src/Pages/products/ProductPricing.tsx](src/Pages/products/ProductPricing.tsx) | Formulaire prix | 280 | 2026-10-25 |
| [src/Pages/products/ProductPublication.tsx](src/Pages/products/ProductPublication.tsx) | Publication/état produit | 209 | 2026-11-14 |
| [src/Pages/products/ProductReviewModal.tsx](src/Pages/products/ProductReviewModal.tsx) | Revue avant publication | 440 | 2026-11-14 |
| [src/Pages/products/ProductShipping.tsx](src/Pages/products/ProductShipping.tsx) | Paramètres expédition | 292 | 2026-11-29 |
| [src/Pages/products/ProductsNew.tsx](src/Pages/products/ProductsNew.tsx) | Création/édition orchestrée | 1 268 | 2026-11-29 |

### Réglages, composants, hooks, services et types

| Fichier | Rôle | Lignes | Dernière modification Git |
|---|---|---:|---|
| [src/Pages/settings/AccountSecurityActions.tsx](src/Pages/settings/AccountSecurityActions.tsx) | Changement email/mdp/suppression | 207 | 2026-11-22 |
| [src/Pages/settings/GeneralSettings.tsx](src/Pages/settings/GeneralSettings.tsx) | Réglages généraux/avatar | 755 | 2026-10-26 |
| [src/Pages/settings/NotificationSettings.tsx](src/Pages/settings/NotificationSettings.tsx) | Réglages notifications | 379 | 2026-10-25 |
| [src/Pages/settings/ProfileInformation.tsx](src/Pages/settings/ProfileInformation.tsx) | Ancienne page profil complète | 1 952 | 2026-10-25 |
| [src/Pages/settings/SecuritySettings.tsx](src/Pages/settings/SecuritySettings.tsx) | Sécurité/MFA | 454 | 2026-10-25 |
| [src/Pages/settings/Settings.tsx](src/Pages/settings/Settings.tsx) | Conteneur onglets settings | 63 | 2026-10-22 |
| [src/Pages/settings/SettingsHeader.tsx](src/Pages/settings/SettingsHeader.tsx) | En-tête settings | 37 | 2026-10-25 |
| [src/Pages/settings/SettingsTabs.tsx](src/Pages/settings/SettingsTabs.tsx) | Onglets settings | 84 | 2026-10-25 |
| [src/Pages/store/MyStore.tsx](src/Pages/store/MyStore.tsx) | Gestion boutique vendeur | 82 | 2026-10-23 |
| [src/Pages/store/StoreSettings.tsx](src/Pages/store/StoreSettings.tsx) | Ancien composant settings magasin | 1 | 2026-10-22 |
| [src/components/ErrorBoundary.tsx](src/components/ErrorBoundary.tsx) | Error boundary React globale | 67 | 2026-10-25 |
| [src/components/Notifications/NotificationCenter.tsx](src/components/Notifications/NotificationCenter.tsx) | Centre notifications/navigation | 353 | 2026-10-25 |
| [src/components/ProtectedRoute.tsx](src/components/ProtectedRoute.tsx) | Auth guard et challenge MFA | 150 | 2026-11-29 |
| [src/components/layout/Navbar.tsx](src/components/layout/Navbar.tsx) | Navigation supérieure | 441 | 2026-11-29 |
| [src/components/layout/Sidebar.tsx](src/components/layout/Sidebar.tsx) | Navigation latérale | 713 | 2026-11-29 |
| [src/components/routing/EditorRouteWrapper.tsx](src/components/routing/EditorRouteWrapper.tsx) | Résolution du slug éditeur | 16 | 2026-10-23 |
| [src/components/routing/StoreResolver.tsx](src/components/routing/StoreResolver.tsx) | Chargement/contrôle de boutique | 92 | 2026-10-23 |
| [src/components/store/CustomizeButton.tsx](src/components/store/CustomizeButton.tsx) | Accès éditeur boutique | 29 | 2026-10-25 |
| [src/components/store/StoreHeader.tsx](src/components/store/StoreHeader.tsx) | En-tête boutique | 48 | 2026-10-25 |
| [src/components/store/StoreInformationForm.tsx](src/components/store/StoreInformationForm.tsx) | Formulaire identité boutique | 71 | 2026-10-25 |
| [src/components/store/StoreOverview.tsx](src/components/store/StoreOverview.tsx) | Résumé boutique | 68 | 2026-10-25 |
| [src/components/store/StorePublishPanel.tsx](src/components/store/StorePublishPanel.tsx) | Publication boutique | 52 | 2026-10-25 |
| [src/components/store/StoreSidebar.tsx](src/components/store/StoreSidebar.tsx) | Sidebar de boutique | 38 | 2026-10-23 |
| [src/components/ui/Button.tsx](src/components/ui/Button.tsx) | Bouton partagé | 65 | 2026-08-30 |
| [src/components/ui/DropdownMenu.tsx](src/components/ui/DropdownMenu.tsx) | Menu déroulant partagé | 55 | 2026-08-19 |
| [src/components/ui/Skeleton.tsx](src/components/ui/Skeleton.tsx) | Skeleton partagé | 13 | 2026-09-02 |
| [src/data/storeCountries.ts](src/data/storeCountries.ts) | Référentiel pays | 35 | 2026-10-22 |
| [src/hooks/useDashboard.ts](src/hooks/useDashboard.ts) | Chargement/Realtime dashboard | 170 | 2026-10-23 |
| [src/hooks/useNotifications.ts](src/hooks/useNotifications.ts) | État et opérations notifications | 431 | 2026-10-06 |
| [src/hooks/useOrders.ts](src/hooks/useOrders.ts) | Chargement commandes | 519 | 2026-10-22 |
| [src/hooks/usePushNotifications.ts](src/hooks/usePushNotifications.ts) | Cycle de vie notifications push | 320 | 2026-11-22 |
| [src/hooks/useStore.ts](src/hooks/useStore.ts) | Accès au contexte boutique | 181 | 2026-10-23 |
| [src/layouts/DashboardLayout.tsx](src/layouts/DashboardLayout.tsx) | Layout desktop/mobile dashboard | 168 | 2026-10-25 |
| [src/lib/csrf.ts](src/lib/csrf.ts) | Helpers CSRF/sessionStorage | 65 | 2026-09-02 |
| [src/lib/passwordPolicy.ts](src/lib/passwordPolicy.ts) | Politique frontend mot de passe | 5 | 2026-10-23 |
| [src/lib/pushNotifications.ts](src/lib/pushNotifications.ts) | API Web Push navigateur | 210 | 2026-10-06 |
| [src/lib/rateLimiting.ts](src/lib/rateLimiting.ts) | Limiteur mémoire UI/debounce | 97 | 2026-10-01 |
| [src/lib/registerServiceWorker.ts](src/lib/registerServiceWorker.ts) | Enregistrement SW | 43 | 2026-10-06 |
| [src/lib/supabase.ts](src/lib/supabase.ts) | Client Supabase typé | 15 | 2026-10-23 |
| [src/services/dashboard.service.ts](src/services/dashboard.service.ts) | Requêtes et agrégations dashboard | 1 606 | 2026-11-30 |
| [src/services/notifications.service.ts](src/services/notifications.service.ts) | Requêtes/Realtime notifications | 364 | 2026-11-22 |
| [src/services/orders.service.ts](src/services/orders.service.ts) | Commandes, statuts et wallet | 383 | 2026-11-22 |
| [src/services/productImageAccess.ts](src/services/productImageAccess.ts) | Accès images via service public | 41 | 2026-11-29 |
| [src/services/productsService.ts](src/services/productsService.ts) | CRUD produits et assets | 1 387 | 2026-11-30 |
| [src/services/profileService.ts](src/services/profileService.ts) | Opérations profil | 53 | 2026-10-22 |
| [src/services/pushSubscriptions.service.ts](src/services/pushSubscriptions.service.ts) | Persistence abonnements push | 129 | 2026-10-06 |
| [src/services/storeEditor.service.ts](src/services/storeEditor.service.ts) | Lecture/écriture éditeur boutique | 219 | 2026-10-22 |
| [src/services/storeService.ts](src/services/storeService.ts) | Opérations boutique | 117 | 2026-10-22 |
| [src/types/database.ts](src/types/database.ts) | Types générés du schéma local | 523 | uncommitted |
| [src/types/order.types.ts](src/types/order.types.ts) | Fichier de types vide | 0 | 2026-09-30 |
| [src/types/profile.ts](src/types/profile.ts) | Types profil | 10 | 2026-10-01 |
| [src/types/stats.types.ts](src/types/stats.types.ts) | Fichier de types vide | 0 | 2026-09-30 |
| [src/types/store.ts](src/types/store.ts) | Types boutique/éditeur | 60 | 2026-10-22 |
| [src/utils/stats/chart.stats.ts](src/utils/stats/chart.stats.ts) | Fichier utilitaire vide | 0 | 2026-09-30 |
| [src/utils/stats/index.ts](src/utils/stats/index.ts) | Barrel vide | 0 | 2026-09-30 |
| [src/utils/stats/order.stats.ts](src/utils/stats/order.stats.ts) | Fichier utilitaire vide | 0 | 2026-09-30 |
| [src/utils/stats/period.utils.ts](src/utils/stats/period.utils.ts) | Fichier utilitaire vide | 0 | 2026-09-30 |
| [src/utils/stats/revenue.stats.ts](src/utils/stats/revenue.stats.ts) | Fichier utilitaire vide | 0 | 2026-09-30 |
| [src/utils/stats/store.stats.ts](src/utils/stats/store.stats.ts) | Fichier utilitaire vide | 0 | 2026-09-30 |
| [src/views/DskStoreEditorView.tsx](src/views/DskStoreEditorView.tsx) | View enveloppant StoreResolver | 27 | 2026-11-22 |

### Supabase Edge Functions

| Fichier | Rôle | Lignes | Dernière modification Git |
|---|---|---:|---|
| [supabase/functions/delete-account/index.ts](supabase/functions/delete-account/index.ts) | Suppression Auth et nettoyage partiel | 114 | 2026-11-29 |
| [supabase/functions/send-notification-email/index.ts](supabase/functions/send-notification-email/index.ts) | Envoi email Resend déclenché par webhook | 114 | 2026-11-29 |
| [supabase/functions/send-push/index.ts](supabase/functions/send-push/index.ts) | Envoi Web Push | 303 | 2026-11-22 |
| [supabase/functions/serve-product-image/index.ts](supabase/functions/serve-product-image/index.ts) | Autorisation/stream d’images produit | 284 | 2026-11-30 |

## 4. Stack, routes et flux applicatifs

### 4.1 Stack observée

Versions exactes installées constatées par `npm ls --depth=0`; versions de code déclarées dans `package.json` sont généralement des plages `^`.

| Paquet | Version installée | Usage constaté |
|---|---:|---|
| React / React DOM | 19.2.8 | UI |
| TypeScript | 5.6.3 | Types et compilation |
| Vite | 8.2.1 | Dev server/bundler |
| `@supabase/supabase-js` | 2.112.4 | Auth, PostgREST, Storage, Realtime |
| `react-router-dom` | 7.18.2 | Routes SPA |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.3 / 4.3.3 | Styles |
| Framer Motion | 14.3.0 | Animations |
| Lucide React | 1.31.0 | Icônes |
| Recharts | 3.10.1 | Graphiques |
| `rollup-plugin-visualizer` | 7.1.1 | Rapport bundle |
| ESLint | 10.8.1 | Lint |
| `typescript-eslint` | 8.67.0 | Lint TypeScript |
| `@vitejs/plugin-react` | 6.0.5 | Plugin React |
| `eslint-plugin-react-hooks` | 7.1.1 | Règles React hooks |
| `eslint-plugin-react-refresh` | 0.5.4 | Fast refresh lint |
| `@eslint/js` | 10.0.1 | Configuration ESLint |
| `globals` | 17.11.0 | Globals ESLint |
| `@types/node` | 24.13.3 | Types config Node |
| `@types/react` / `@types/react-dom` | 19.2.18 / 19.2.4 | Types React |

Pas de bibliothèque UI complète, de store externe, de formulaire ou validation tierce (Zod/Yup), ni de couche de traduction détectée. Les formulaires s’appuient sur composants maison, Tailwind et validations manuelles.

Scripts package : `dev` (`vite --open`), `build` (`tsc -b && vite build`), `lint` (`eslint .`), `preview` (`vite preview`). Aucun script `test`. `npm ls --depth=0` ne signale pas de dépendance directe manquante; l’audit de vulnérabilités n’a pas été fait car il nécessiterait un accès réseau.

### 4.2 Carte des routes

| Route | Accès / composant | Découpage et état |
|---|---|---|
| `/` | Publique — `PublicHome` | Lazy, page statique |
| `/signin` | Publique — `SignIn` | Lazy, validation et erreur générique |
| `/signup` | Publique — `SignUp` | Lazy, confirmation par code OTP |
| `/forgot-password` | Publique — `ForgotPassword` | Lazy, réponse générique contre l’énumération d’emails |
| `/reset-password` | Publique — `ResetPassword` | Lazy, exige session de récupération |
| `/dashboard` | Protégée — redirection vers `home` | Le layout vérifie Auth/MFA |
| `/dashboard/home` | Protégée — `Dashboard` | Lazy; skeleton et erreur visibles |
| `/dashboard/finance` | Protégée — `FinancePage` | Lazy, contenu statique |
| `/dashboard/help` | Protégée — `HelpPage` | Lazy, contenu statique |
| `/dashboard/notifications` | Protégée — `NotificationsPage` | Lazy, états chargement/erreur/vide |
| `/dashboard/products/new` | Protégée — `ProductsNew` | Lazy, création produit |
| `/dashboard/settings` | Protégée — `Settings` | Onglets général, notifications, sécurité/MFA |
| `/dashboard/store` | Protégée — `MyStore` | Gestion boutique |
| `/dashboard/leaderboard` | Protégée — `Leaderboard` | Liste/statistiques commandes |
| `/dashboard/orders/:orderId` | Protégée — `OrderPage` | Détail commande |
| `/dashboard/leaderboard/orders/:storeOrderId` | Protégée — `OrderPage` | Détail sous-commande |
| `/dashboard/marketplace` | Protégée — `Marketplace` | Catalogue d’administration |
| `/dashboard/marketplace/:productId` | Protégée — `MarketplaceProductDetails` | Détail catalogue |
| `/dashboard/marketplace/:productId/edit` | Protégée — `ProductsNew` | Édition produit |
| `/editeur/:slug` | Protégée — `EditorRouteWrapper`/`StoreResolver` | Chargement, erreur d’accès et éditeur |
| `*` | `NotFound` | Page 404 |

`ProtectedRoute` demande un challenge TOTP lorsque la session est AAL1 et qu’un facteur est vérifié. `PublicRoute` ne vérifie pas `isLoading` avant de rendre la page; un bref affichage public avant redirection d’une session existante est possible. Le fallback `RouteLoading` est une boîte vide, sans texte ni spinner.

### 4.3 Flux de données et erreurs

- Entrée : `main.tsx` → `ErrorBoundary` → `AuthcontextProvider` → `ProfileProvider` → `RouterProvider`.
- État global : `Authcontext` (session), `ProfileContext`, `StoreContext`, `StoreCartContext`; le reste vit dans les hooks ou l’état local React. Aucun Redux/Zustand/Query cache détecté.
- Flux courant : page → hook (`useDashboard`, `useOrders`, `useNotifications`, `useStore`) → service → `supabase-js`; mutations renvoient erreurs, souvent relancées en `Error`, puis affichées par la page.
- `Marketplace.tsx`, `GeneralSettings.tsx` et `ProfileInformation.tsx` importent directement le client Supabase; les deux derniers font surtout des opérations Storage/profil qui gagneraient à être encapsulées dans les services. Certaines pages agrègent encore beaucoup de logique d’état et de présentation.
- Plusieurs contextes fournissent un objet valeur recréé; le contexte Auth peut provoquer des re-renders chez ses consommateurs à chaque changement de session/chargement. Constat de structure, pas mesuré par profiler.
- Les services ont généralement des erreurs explicites; exceptions notables : fallback vide `getDashboardData` si utilisateur absent (`dashboard.service.ts:601`) et capture qui retourne `[]` dans les statistiques commandes (`LeaderboardStatcard.tsx:329`). Les repliements à zéro/null doivent rester distingués d’une vraie mesure nulle.

## 5. Architecture et qualité

### 5.1 Fichiers volumineux (>300 lignes)

38 fichiers de `src/`/Edge Functions dépassent 300 lignes. Les plus problématiques par taille et responsabilités mêlées :

| Fichier | Lignes | Observation |
|---|---:|---|
| [src/index.css](src/index.css) | 358 | Feuille de style globale étendue |
| [src/Pages/settings/ProfileInformation.tsx](src/Pages/settings/ProfileInformation.tsx) | 1 952 | Ancien écran profil complet, sous-composants/formulaires et accès Supabase; aucun appelant détecté |
| [src/services/dashboard.service.ts](src/services/dashboard.service.ts) | 1 606 | Requêtes, transformations et métriques multiples |
| [src/services/productsService.ts](src/services/productsService.ts) | 1 387 | CRUD produit, images, fichiers numériques, copie et compensation Storage |
| [src/Pages/products/ProductsNew.tsx](src/Pages/products/ProductsNew.tsx) | 1 268 | Formulaire orchestrateur et validations nombreux |
| [src/Pages/leaderboard/OrderPage.tsx](src/Pages/leaderboard/OrderPage.tsx) | 867 | Vue et actions détaillées commande |
| [src/Pages/auth/SignUp.tsx](src/Pages/auth/SignUp.tsx) | 810 | Formulaire et parcours OTP complets |
| [src/Pages/settings/GeneralSettings.tsx](src/Pages/settings/GeneralSettings.tsx) | 755 | Réglages profil/Storage dans un écran |
| [src/components/layout/Sidebar.tsx](src/components/layout/Sidebar.tsx) | 713 | Navigation et interactions mobile/desktop |
| [src/Pages/marketplace/ProductRow.tsx](src/Pages/marketplace/ProductRow.tsx) | 636 | Présentation et actions produit |
| [src/Pages/products/ProductPreview.tsx](src/Pages/products/ProductPreview.tsx) | 606 | Prévisualisation longue |
| [src/Pages/products/ProductDetails.tsx](src/Pages/products/ProductDetails.tsx) | 526 | Formulaire et types produit |
| [src/hooks/useOrders.ts](src/hooks/useOrders.ts) | 519 | Hook volumineux, mélange chargement et mutations |
| [src/Pages/leaderboard/LeaderboardOrders.tsx](src/Pages/leaderboard/LeaderboardOrders.tsx) | 485 | Liste/statistiques/affichage |
| [src/Pages/leaderboard/LeaderboardStatcard.tsx](src/Pages/leaderboard/LeaderboardStatcard.tsx) | 467 | Calculs et rendu statistique |
| [src/Pages/auth/SignIn.tsx](src/Pages/auth/SignIn.tsx) | 461 | Formulaire/auth/présentation |
| [src/Pages/settings/SecuritySettings.tsx](src/Pages/settings/SecuritySettings.tsx) | 454 | MFA et actions de sécurité |
| [src/components/layout/Navbar.tsx](src/components/layout/Navbar.tsx) | 441 | Navigation et menus |
| [src/Pages/products/ProductReviewModal.tsx](src/Pages/products/ProductReviewModal.tsx) | 440 | Modale de revue |
| [src/hooks/useNotifications.ts](src/hooks/useNotifications.ts) | 431 | Hook et mutations Realtime |
| [src/Pages/marketplace/MarketplaceProductDetails.tsx](src/Pages/marketplace/MarketplaceProductDetails.tsx) | 419 | Détail catalogue |
| [src/Context/Authcontext.tsx](src/Context/Authcontext.tsx) | 414 | Tous les flux Auth dans un contexte |
| [src/Pages/dashboard/DashChart.tsx](src/Pages/dashboard/DashChart.tsx) | 404 | Graphique volumineux, heureusement lazy |
| [src/Pages/products/ProductImages.tsx](src/Pages/products/ProductImages.tsx) | 401 | Sélection/tri/preview images |
| [src/Pages/marketplace/Marketplace.tsx](src/Pages/marketplace/Marketplace.tsx) | 393 | Page, requêtes directes et Realtime |
| [src/Pages/products/ProductInventory.tsx](src/Pages/products/ProductInventory.tsx) | 385 | UI de stock, schéma actif incomplet |
| [src/services/orders.service.ts](src/services/orders.service.ts) | 383 | Commandes/wallet |
| [src/Pages/settings/NotificationSettings.tsx](src/Pages/settings/NotificationSettings.tsx) | 379 | Préférences et push |
| [src/Pages/products/ProductOptions.tsx](src/Pages/products/ProductOptions.tsx) | 365 | UI options |
| [src/services/notifications.service.ts](src/services/notifications.service.ts) | 364 | Notifications et Realtime |
| [src/components/Notifications/NotificationCenter.tsx](src/components/Notifications/NotificationCenter.tsx) | 353 | Centre, navigation et hook |
| [src/Pages/dashboard/Dashboard.tsx](src/Pages/dashboard/Dashboard.tsx) | 324 | Composition dashboard |
| [src/Pages/StoreEditor/StoreEditorPage.tsx](src/Pages/StoreEditor/StoreEditorPage.tsx) | 326 | Éditeur/preview et panier local |
| [src/Pages/marketplace/marketplace.service.ts](src/Pages/marketplace/marketplace.service.ts) | 330 | Requêtes catalogue et agrégations |
| [src/hooks/usePushNotifications.ts](src/hooks/usePushNotifications.ts) | 320 | État permission/subscription |
| [supabase/functions/send-push/index.ts](supabase/functions/send-push/index.ts) | 303 | Envoi fan-out push |

### 5.2 Code mort, duplication, imports

- `App.tsx` retourne `null` et annonce lui-même ne pas être utilisé; `main.tsx` initialise le routeur.
- Fichiers vides : `MarketplacePagination.tsx`, `types/order.types.ts`, `types/stats.types.ts` et les six fichiers `src/utils/stats/*`.
- Recherche d’imports/usages par nom : aucun consommateur trouvé pour `ProfileInformation.tsx`, `Pages/dashboard/MarketplaceList.tsx`, `Pages/marketplace/MarketplaceFilters.tsx`, `MarketplaceGrid.tsx`, `MarketplaceSkeleton.tsx`, `Pages/store/StoreSettings.tsx`, `lib/csrf.ts`, `components/ui/DropdownMenu.tsx` et `components/ui/Skeleton.tsx`. À confirmer avec un outil de graphe de modules avant suppression; les exports dynamiques/indirects peuvent échapper à `grep`.
- Deux composants `MarketplaceList` coexistent sous `dashboard/` et `marketplace/`; seul celui du dossier marketplace est importé.
- Dépendances circulaires statiques : `Settings.tsx` ↔ `SettingsTabs.tsx`, et le formulaire `ProductsNew.tsx` ↔ plusieurs sous-composants. Les imports inverses observés sont `import type`, donc effacés à la compilation et pas de cycle runtime établi.
- Nommage irrégulier (`DahWallet`, `DOCPERFORMANCE`, `DskStoreEditorView`) et ordre/indentation hétérogènes, sans effet fonctionnel démontré.

### 5.3 Marqueurs et erreurs

| Marqueur | Résultat dans `src/` |
|---|---:|
| `any` littéral | 0 |
| `@ts-ignore` / `@ts-expect-error` | 0 |
| `eslint-disable` | 4 |
| `TODO` / `FIXME` / `HACK` | 0 |
| `console.log` | 2 |

Les 4 suppressions ESLint sont des exceptions ciblées de hooks/React Refresh. Les deux logs sont le statut Realtime des commandes et l’enregistrement du service worker. De nombreux `console.error` existent; plusieurs incluent des objets d’erreur complets. La fonction email journalise le corps d’erreur renvoyé par Resend (`send-notification-email/index.ts:109`), à vérifier avant d’y laisser passer des métadonnées/PII.

Les pages de connexion affichent un message générique; l’interface de récupération indique « si cette adresse est associée à un compte », ce qui ne révèle pas son existence. Les erreurs brutes restent visibles sur certains parcours MFA/OTP ou dans les pages de réglages.

### 5.4 États par route/page

Évaluation statique, non test visuel navigateur.

| Page | Chargement | Erreur | Vide/succès |
|---|---|---|---|
| Accueil public | Non requis | Error boundary route | Contenu statique |
| Connexion | Bouton soumis | Message générique | Non pertinent |
| Inscription | Bouton soumis | Création générique; OTP plus explicite | Écran confirmation |
| Mot de passe oublié | Bouton soumis | Générique | Succès générique anti-énumération |
| Réinitialisation | Bouton soumis + auth | Lien invalide/erreur | Pas de page dédiée succès |
| Dashboard | Skeleton | Oui, hook/services | Certaines cartes se replient à des valeurs neutres |
| Finance / aide | Non | Non détecté | Pages statiques |
| Notifications | Oui | Oui | État vide explicite |
| Produit nouveau/édition | Oui au chargement | Oui, erreurs formulaire/service | Pas de page état vide |
| Settings | Sous-écrans | Partiel | Pas de gestion globale |
| Boutique | Oui | Oui | Dépend du contexte |
| Leaderboard | Oui | Oui | États partiels selon tableau |
| Détail commande | Oui | Oui | Cas introuvable |
| Marketplace | Skeleton/chargement | Oui | État vide explicite |
| Détail marketplace | Oui | Oui | Produit introuvable |
| Éditeur boutique | Oui dans `StoreResolver` | Oui (accès/chargement) | Pas de donnée store |

### 5.5 Tests et commandes

`package.json` n’a aucun script de test et `src/` ne contient pas de test unitaire/DOM. Les tests existants sont des scripts locaux sous `supabase/tests/` : Auth/Inbucket/MFA, matrice RLS CRUD, contraintes, migration, fonctions, vue et Storage API. Les résultats d’exécution locale déjà consignés dans la session précédente sont : **18/18 Auth**, **37/37 4D**, **165/165 Storage**; la matrice SQL RLS et les assertions migration passaient. Ils ne sont pas rejoués dans cet audit en lecture seule.

Les tests vérifient surtout policies/contrats locaux; il manque des parcours navigateur de checkout, passerelle de paiement, stock concurrent, téléchargements acheteur de produit numérique, et suppression de compte avec stockage réellement défaillant. Les fonctions de commande et de suppression ne sont donc pas couvertes de bout en bout.

## 6. Sécurité et dépôt

### 6.1 Recherche de secrets et ignore rules

- Scan de motifs de clés JWT, Resend, AWS, Stripe, clés privées et service-role : **aucune occurrence détectée** dans les fichiers analysés ni dans les 25 derniers commits examinés; seuls chemins/compteurs ont été produits, aucune valeur de secret affichée.
- Limite : ce scan de signatures n’est pas une preuve d’absence de secrets arbitraires. `.env.local` existe par son nom mais son contenu n’a pas été consulté; les fichiers `.temp` n’ont pas été audités comme contenu.
- `.gitignore` ignore `.env`, `.env.*` sauf `.env.example`, `node_modules/`, `dist/`, `supabase/.temp/`, exports `*.dump` et `supabase/baseline_prod_data.sql`. Il n’ignore pas les sauvegardes génériques `*.bak`, `*.orig`, `*~`.
- `bundle-analysis.html` est présent et suivi par Git; `vite.config.ts` le génère au prochain build. `supabase/baseline_prod_schema.sql` est ignoré mais présent sur disque.

### 6.2 Variables Vite

| Variable | Où | Nature |
|---|---|---|
| `VITE_SUPABASE_URL` | client Supabase / accès image | URL de projet, publique |
| `VITE_SUPABASE_ANON_KEY` | client Supabase | clé publishable/anon, publique, doit s’appuyer sur RLS |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | alternative anon | clé publishable, publique |
| `VITE_VAPID_PUBLIC_KEY` | Web Push navigateur | clé publique VAPID; la clé privée reste côté Edge Function |

Aucune référence `service_role` côté client `src/` n’a été trouvée. Les fonctions Edge lisent `SUPABASE_SERVICE_ROLE_KEY` côté serveur.

### 6.3 Sink, redirections et stockage navigateur

- Aucune occurrence de `dangerouslySetInnerHTML`, `innerHTML` ou `eval` trouvée.
- Aucun lien `<a>` avec URL HTTP statique ou `target="_blank"` détecté dans les composants parcourus; pas d’usage de `rel` à contrôler pour ces liens. Les liens externes vers Google Fonts existent dans `index.html`.
- Redirections frontend observées : routes internes via `navigate`, OAuth vers `window.location.origin/dashboard`, récupération vers `/reset-password`; pas de destination arbitraire issue d’une entrée utilisateur repérée.
- `sessionStorage` contient un jeton CSRF généré, dans `lib/csrf.ts`; aucun import consommateur détecté. `localStorage` est utilisé pour des préférences de notifications. Le client Supabase ne désactive pas la persistance Auth; par défaut le SDK conserve la session navigateur, ce qui inclut les jetons Auth (inférence fondée sur le comportement par défaut du SDK, aucun contenu de stockage utilisateur inspecté).
- Le fichier profil de 1 952 lignes semble stocker des préférences de notifications, pas de mot de passe/jeton dans son usage explicite.

### 6.4 Edge Functions

| Fonction | Auth / validation constatée dans le code | CORS / secrets / risque |
|---|---|---|
| `delete-account` | `verify_jwt=true`, relit l’utilisateur par bearer, exige phrase de confirmation, JSON contrôlé | CORS `*`; secret service-role et Resend serveur. Suppression Auth avant nettoyage Storage; réponse `success:true` même si `avatarCleanup="incomplete"`; voir 10.3. |
| `send-notification-email` | `verify_jwt=false`, exige bearer `RESEND_WEBHOOK_SECRET`, JSON et ID notification non vide, type limité à order/payment | Pas de CORS explicite (appel prévu serveur). Service-role/Resend serveur. Loggue la réponse texte d’erreur Resend. |
| `send-push` | `verify_jwt=false`, exige bearer `PUSH_WEBHOOK_SECRET`, valide JSON non vide et ID | Pas de CORS explicite (appel serveur). Service-role et VAPID serveur. Envoie seulement au destinataire résolu de la notification. |
| `serve-product-image` | `verify_jwt=false`; ID UUID obligatoire; bearer user vérifié si fourni; contrôle produit publié + boutique active ou propriétaire; bucket/path/MIME/signature/taille contrôlés | CORS `*`; service-role utilisé uniquement pour lire après autorisation. Bucket public permet aussi un GET direct contournant cette fonction; absence de cache confirmée par headers `no-store`. |

Les clés privées ne sont lues que via `Deno.env`; aucun secret n’est écrit dans `supabase/config.toml` actuellement. `send-push` et email dépendent du secret webhook car la vérification JWT plateforme est désactivée; leur sécurité dépend du maintien et de la rotation correcte de ce secret.

## 7. Base de données et migrations locales

### 7.1 Migrations actives

Constaté en local : table `supabase_migrations.schema_migrations` contient les 12 versions listées ci-dessous; les 13 SQL sous `migrations_archive/` ne figurent pas dans l’historique actif. `migrations_archive/README.md` confirme qu’elles sont conservées comme archive, non applicables. Les fichiers d’archive incluent notamment les évolutions inventaire et détails produit décrites dans le README.

| Ordre / migration | Objet | Risque principal |
|---|---|---|
| `20261201000000_baseline.sql` | Baseline schéma, rôles/grants initiaux, fonctions, policies, triggers, buckets/extensions | Point de départ très large; contient encore des grants historiques ensuite restreints |
| `20261202000000_product_files_and_images.sql` | Aligne `product_files.storage_path`, ajoute `product_images.storage_bucket`/index | Migration de compatibilité des données et chemins |
| `20261202010000_product_image_visibility.sql` | Visibilité métadonnées publiée + boutique active ou propriétaire | Les URL du bucket public restent accessibles hors policy SQL |
| `20261202020000_storage_policies.sql` | Définit 4 buckets et policies de chemins/propriétaires | Les policies doivent rester synchronisées avec les chemins utilisés en UI |
| `20261202030000_store_settings.sql` | Colonnes de paramètres boutique utilisées par l’éditeur | Duplications conceptuelles des colonnes historiques |
| `20261202040000_constraints_and_indexes.sql` | Index FK, validations FK, CHECK prix/statuts, suppression index redondant | Revalidation d’une baseline invalide peut échouer si données non conformes |
| `20261202050000_privileges_and_onboarding.sql` | REVOKE/GRANT et déclencheur d’onboarding unique | Changement de grants peut casser des consommateurs non inventoriés |
| `20261202060000_vendor_orders_privileges.sql` | Restreint les privilèges DML de la vue commandes | Garde les accès directs aux tables inchangés |
| `20261203000000_security_definer_privileges.sql` | Révoque EXECUTE client non requis, conserve MFA/`owns_store`, supprime `handle_new_user` | Revoke/GRANT doit suivre les futurs nouveaux appelants |
| `20261203010000_vendor_orders_minimal_columns.sql` | Réduit la projection `vendor_orders`, retire le total global | Une vue n’empêche pas un accès direct autorisé à `orders` |
| `20261203020000_ai_usage_anonymize_on_user_delete.sql` | FK `ai_usage.user_id` nullable, `ON DELETE SET NULL` | Conservation indirectement identifiable par `store_id` |
| `20261203030000_public_function_default_acl.sql` | Révoque EXECUTE par défaut PUBLIC et clients pour fonctions créées par `postgres` | Ne couvre pas les objets futurs créés par un autre rôle (cf. limite ci-dessous) |

### 7.2 Schéma et appels frontend

Constaté à l’exécution locale : **17 tables publiques**, une vue `vendor_orders`, **55 policies publiques**; la recherche du catalogue ne trouve pas `public_product_sales`. RLS est activée sur les 17 tables et n’est forcée sur aucune. Le schéma généré localement est dans `src/types/database.ts`.

Constaté dans le code et dans le type généré : `productsService.ts` écrit/lit `brand`, `sku`, `weight`, `length`, `width`, `height`, `options`, `product_type`, `track_inventory`, `stock_quantity`; ces colonnes sont **absentes** de `public.products` local. Elles existent dans les anciennes migrations de détails/inventaire archivées. `marketplace.service.ts` requête `public_product_sales`, également absent du schéma/types locaux. Le contrôle TypeScript explicite échoue en conséquence.

Autres tables publiques non référencées par les appels `.from()` frontend recensés : `ai_usage`, `plans`, `subscriptions`, `subscription_events`, `store_templates`, `store_template_assignments`. À l’inverse, la requête `.from("avatars")` est un bucket Storage, pas une table `public`.

Comparaison littérale approximative des colonnes locales vs identifiants `src/` : candidates sans référence textuelle (les `select("*")`, alias, objets JSON ou accès dynamique peuvent rendre la liste incomplète) :

```text
ai_usage.feature, model, input_tokens, output_tokens, request_count
notifications.recipient_id, dedupe_key
orders.customer_user_id
plans.price_monthly, price_yearly, features, limits, is_active
products.cover_image_url
store_settings.banner_url, secondary_color, font_family, social_links,
  delivery_settings, payment_settings
store_template_assignments.template_id, customizations
store_templates.preview_image_url, access_tier, is_published
stores.logo_url
subscription_events.subscription_id, provider_event_id, event_type
subscriptions.plan_id, billing_interval, provider_customer_id,
  provider_subscription_id, current_period_start, current_period_end,
  cancel_at_period_end
```

### 7.3 Fonctions SECURITY DEFINER, triggers et policies

Constaté à l’exécution locale : **13 fonctions SECURITY DEFINER**. Seules `create_multivendor_order` (anon et authenticated), `owns_store(uuid)` (authenticated) et `authenticated_mfa_requirement_met()` (authenticated) ont un droit client. Les 10 restantes n’ont pas de droit client : `archive_store_before_auth_user_delete`, `create_order_notification`, `create_order_status_notification`, `create_payment_notification`, `guard_store_premium_settings`, `guard_store_template_assignment`, `has_store_feature`, `initialize_auth_user`, `rls_auto_enable`, `update_updated_at`. Le déclencheur redondant `handle_new_user` a été supprimé par migration.

| Table / objet | Policies publiques locales | Fonction/trigger pertinent |
|---|---|---|
| `profiles` | MFA restrictive, scope select/update du propriétaire | `profiles_updated_at` |
| `stores` | MFA, insertion/lecture/update propriétaire, lecture publique active | `archive_store_before_auth_user_delete` met propriétaire NULL et statut inactive |
| `products` | MFA, lecture publique contrôlée, scope restrictif, insert/update/delete vendeur | `products_updated_at` |
| `product_images` | MFA, lecture published + store active ou propriétaire, CRUD propriétaire | — |
| `product_files` | MFA, CRUD propriétaire | — |
| `orders` | MFA, lecture client, `orders_vendor_read` par store participant | insert/status/payment notifications |
| `order_items` | MFA, lecture client/vendeur | — |
| `store_orders` | MFA, lecture/update vendeur | Aucun trigger stock constaté |
| `store_settings` | MFA, insert/read/update owner | garde premium insert/update |
| `notifications` | MFA, lecture/update destinataire | triggers depuis orders |
| `push_subscriptions` | MFA, CRUD propriétaire | — |
| `ai_usage` | MFA + lecture propriétaire | FK SET NULL à suppression |
| `plans` | lecture active anon/auth | — |
| `subscriptions` | lecture propriétaire | — |
| `store_templates` | lecture templates publiés | — |
| `store_template_assignments` | CRUD propriétaire | garde template insert/update |
| `subscription_events` | aucune policy applicative listée | — |

Triggers observés : `auth.users` avant DELETE (`archive_store_before_auth_user_delete`) et après INSERT (`initialize_auth_user`); `orders` après INSERT et après UPDATE de statut/paiement (notifications); `products`/`profiles` avant UPDATE (updated_at); `store_settings` et `store_template_assignments` avant INSERT/UPDATE (garde premium/template). Aucun trigger de décrément/restauration de stock n’est présent parmi les 11 triggers applicatifs listés.

Storage local : 4 buckets; `product-covers` et `avatars` publics, `product-covers-draft` et `product-files` privés. Limites observées : 3 MiB images, 2 MiB avatars, 50 MiB fichiers numériques. Six policies `storage.objects` observées : insert/delete cover; ALL draft; ALL digital files; insert/delete avatar. Le bucket public autorise le téléchargement par URL sans SELECT policy.

### 7.4 Points connus/non résolus

| Sujet | État constaté |
|---|---|
| Lecture directe des commandes | `orders_vendor_read` donne accès à toutes les colonnes d’une commande si le marchand participe à l’une de ses `store_orders`. Le total global et les données de livraison sont donc visibles au marchand participant. Le test local de la mission précédente l’a confirmé; la migration de vue ne change pas cette policy. |
| `create_multivendor_order` | SECURITY DEFINER toujours exécutable par anon et authenticated; valide les champs, les produits publiés/boutiques actives et les quantités 1–100, crée order/items/store_orders, mais aucune limite serveur anti-abus. Aucun `.rpc()` frontend recensé; le panier visible n’appelle pas cette fonction. |
| `delete-account` | Trigger archive la boutique (owner NULL, inactive); orders passent par FK `SET NULL`; `ai_usage` maintenant `SET NULL`; profiles/notifications/push subscriptions sont supprimés en cascade. Function nettoie seulement avatars après suppression Auth; produits, couvertures et fichiers digitaux ne sont pas nettoyés. |
| Images à deux buckets | Création publiée → `product-covers`, brouillon → `product-covers-draft`; édition copie au bucket correspondant au statut visé. Si la copie brouillon→public et la mise à jour de la ligne image réussissent puis que l’UPDATE produit échoue, le `catch` ne compense pas ces copies/metadata déjà modifiées. Comme `product-covers` est public, une image d’un produit demeuré draft pourrait être récupérable par URL directe. **Déduit du code; non reproduit pendant cet audit.** |
| Livraison numérique | Upload vendeur dans `product-files` et métadonnées privées; README indique que livraison/téléchargement après achat n’est pas implémenté. |
| Auth locale | `config.toml` active confirmations, MFA, mot de passe 8+, rotation et redirections locales; le template email n’est pas paramétré dans TOML. `SignUp.tsx` attend un OTP; le message local consommé par le test Auth précédent contenait un lien de confirmation par défaut. Le README demande un template personnalisé `.Token`; sans ce réglage, le flux UI local peut diverger du courriel reçu. |
| ACL fonctions par défaut | Le test local a montré que le premier REVOKE de droits par défaut ne supprimait pas le droit global PUBLIC. `20261203030000` corrige `postgres`; tentative locale de changer les ACL de `supabase_admin` refusée au rôle de migration. La création future de fonction par `supabase_admin` reste hors de la correction et n’a pas été validée. |

## 8. Performance, accessibilité et produit

### 8.1 Performance/mobile

- Routes et modules lourds sont chargés par `React.lazy`; le graphe lazy couvre les pages, et `DashChart` est différé séparément. Vite tente de séparer React, Supabase, icônes et Recharts.
- `bundle-analysis.html` suivi par Git pèse environ 956 KiB; les paquets installés mesurés : `recharts` 9,6 MiB, `framer-motion` 7,4 MiB, `lucide-react` 41 MiB (package complet, le tree-shaking réduit le bundle), `@supabase/supabase-js` 756 KiB, React Router 36 KiB, Tailwind 860 KiB. Aucun poids de bundle réseau réel/gzip n’a été mesuré.
- `HeroImage.webp` fait 48 KiB, 1600×978, préchargée en priorité; favicon PNG 68 KiB. 18 balises `<img>` et 18 `alt=` repérés, mais un seul attribut `loading="lazy"`; pas de `srcSet`/tailles responsives relevé.
- Quatre canaux Realtime sont observés (commandes, notifications, dashboard, marketplace), avec nettoyage dans les hooks/services et parfois debounce de 200 ms. Pas de mesure de rafales réseau/rendering.
- Le service worker gère seulement `push` et clic notification; aucun cache de ressources/fallback réseau. Pas de manifest, installation PWA/offline non démontrée.
- Le build n’a pas été lancé : `vite.config.ts` configure `visualizer({ open: true, filename: "bundle-analysis.html" })`, qui écrirait sur un fichier suivi par Git.

### 8.2 Responsive et accessibilité

- `index.html` déclare `lang="fr"`. Les composants contiennent de nombreux breakpoints Tailwind (642 tokens), 160 marqueurs ARIA/roles détectés, et le comptage statique retrouve un `alt` pour chaque `<img>`.
- Des listes à largeur min utilisent `overflow-x-auto`; la sidebar mobile est explicitement différenciée. Plusieurs largeurs fixes/max-width restent présentes pour l’éditeur et les panneaux; pas de test visuel sur petits écrans ni d’analyse de tableaux individuels.
- Contrastes, ordre de focus, traps clavier, annonces d’erreurs/chargement, zoom et lecteurs d’écran non vérifiés avec axe/browser. Les titres/labels sont généralement codés en dur.

### 8.3 Cohérence fonctionnelle

| Fonctionnalité | État déduit du code / vérification |
|---|---|
| Auth email/mot de passe, récupération, MFA | Implémentée; tests Auth locaux antérieurs passés; OTP UI et template local à aligner |
| OAuth Google | Bouton et appel frontend présents; fournisseur/config de production non vérifiés |
| Dashboard/graphique | Implémenté, data chargée par service; schéma produit incomplet affecte certaines métriques |
| CRUD produits/images | UI/service présents; **partiellement cassé** sur schéma local, champs produits absents |
| Stock et variantes | UI et validations frontend présentes; **non fonctionnel dans schéma actif** et aucune transaction stock visible |
| Marketplace | UI présente; **service lit `public_product_sales` absente du schéma généré/local**, TS échoue |
| Boutique/éditeur | Édition et aperçu vendeur présents; route éditeur protégée, pas de route storefront publique distincte dans le router |
| Panier / checkout | `StoreCartContext` ajoute/retire des items en mémoire; aucun checkout, persistance panier, `.rpc()` ou soumission commande frontend recensé |
| Commandes | Liste/détail et changement statut présents; total global exposé via table pour les marchands participants |
| Paiement | Aucun provider de paiement intégré; `updatePaymentStatus` lève explicitement une erreur (« backend de paiement ») |
| Livraison/retours | Statuts existent dans l’UI/DB; logique de stock retour annoncée par README mais absente du schéma actif constaté |
| Produit numérique | Upload vendeur/metadata prévu; livraison client après achat non implémentée |
| Notifications | Notifications web/in-app, push et email serveur présents; intégration réelle des webhooks/secrets non testée |
| Suppression de compte | Appel sécurisé et archivage boutique, mais nettoyage Storage incomplet/partiellement signalé |
| Abonnements | Tables/ACL existent; aucune page/service frontend pour gestion des abonnements repérée |

La documentation présente des instructions obsolètes : `README.md` recommande `supabase db push` et Resend SMTP local, alors que le TOML courant supprime le SMTP Resend pour laisser les emails locaux dans Inbucket. Il décrit aussi les migrations inventory/détails comme actives alors qu’elles sont dans `migrations_archive/`. `AUTH_CHECKLIST_NOUVEAU_PROJET.md` est aligné sur la configuration locale actuelle. Les autres documents de sécurité/Storage contiennent plans, constats historiques et propositions; les fichiers sous `supabase/proposals/` sont explicitement commentés comme non exécutables.

### 8.4 Occurrences de « VendorShell »

35 occurrences dans 24 fichiers, relevées sous réserve des contenus secrets exclus. Les chemins concernés :

`README.md`, `SECURITY_AND_CODE_ANALYSIS.md`, `docs/STORAGE_PHASE1_CORRECTION_PLAN.md`, `docs/STORAGE_TARGET_ARCHITECTURE.md`, `index.html`, `package.json`, `package-lock.json`, `public/sw.js`, `src/Pages/NotFound.tsx`, `src/Pages/StoreEditor/StoreEditorPage.tsx`, `src/Pages/auth/SignIn.tsx`, `src/Pages/auth/SignUp.tsx`, `src/Pages/home/PublicCadreService.tsx`, `PublicFooter.tsx`, `PublicHeader.tsx`, `src/Pages/settings/AccountSecurityActions.tsx`, `src/components/layout/Sidebar.tsx`, `src/hooks/usePushNotifications.ts`, `src/services/dashboard.service.ts`, `src/services/notifications.service.ts`, `src/services/orders.service.ts`, `src/views/DskStoreEditorView.tsx`, `supabase/diagnostics/PHASE1_LOCAL_COMPARISON.md`, `supabase/functions/send-push/index.ts`.

Aucun manifeste PWA/emails versionnés trouvé; un nom `VendorShell` est utilisé comme titre HTML, dans les emails de suppression, l’identité VAPID et les notifications.

## 9. Tableau des problèmes et corrections proposées

| Gravité | Fichier:ligne | Problème | Correction recommandée | Effort |
|---|---|---|---|---|
| **Élevée** | [src/services/productsService.ts:14](src/services/productsService.ts#L14), [src/services/productsService.ts:426](src/services/productsService.ts#L426), [supabase/migrations/20261201000000_baseline.sql:714](supabase/migrations/20261201000000_baseline.sql#L714) | Frontend écrit plusieurs colonnes absentes du schéma local; types générés les omettent; migrations de détails/inventaire sont archivées. Le type-check applicatif remonte des erreurs. | Décider et réintroduire une migration forward-only de schéma produit, régénérer les types, puis tester create/edit/load. | Gros |
| **Élevée** | [src/Pages/marketplace/marketplace.service.ts:132](src/Pages/marketplace/marketplace.service.ts#L132) | Le service appelle `public_product_sales`, absente du schéma et des types locaux. | Ajouter la vue dans une migration si elle fait partie du produit, sinon adapter le service au schéma supporté; tester le marketplace réel. | Moyen |
| **Élevée** | [supabase/migrations/20261201000000_baseline.sql:1396](supabase/migrations/20261201000000_baseline.sql#L1396) | `orders_vendor_read` expose toutes les colonnes d’une commande au marchand lié à une sous-commande; le total global et les coordonnées sont lisibles. Test local antérieur positif. | Réduire les grants/policy directs et servir le strict nécessaire via projection dédiée; revoir PII et sous-total. | Gros |
| **Élevée** | [supabase/migrations/20261201000000_baseline.sql:92](supabase/migrations/20261201000000_baseline.sql#L92), [supabase/migrations/20261201000000_baseline.sql:1811](supabase/migrations/20261201000000_baseline.sql#L1811) | RPC SECURITY DEFINER de création de commandes callable par `anon`; pas de limite d’abus; aucun appel frontend trouvé. Les contrôles métier de prix/état restent présents. | Décider si commande invitée requise; si oui ajouter protections anti-abus/rate limits serveur et test checkout; sinon retirer EXECUTE anon. | Moyen |
| **Élevée** | [README.md:7](README.md#L7), [supabase/migrations/20261201000000_baseline.sql:92](supabase/migrations/20261201000000_baseline.sql#L92), [src/services/orders.service.ts:215](src/services/orders.service.ts#L215) | Stock annoncé comme atomique à la confirmation/annulation/retour, mais schéma actif sans colonnes stock, RPC sans gestion stock, aucun trigger stock. | Réconcilier doc/code et ajouter transaction atomique protégée contre concurrence et double restauration; tester quantité insuffisante, annulation et retour. | Gros |
| **Élevée** | [src/services/productsService.ts:791](src/services/productsService.ts#L791), [src/services/productsService.ts:882](src/services/productsService.ts#L882), [supabase/migrations/20261202020000_storage_policies.sql:7](supabase/migrations/20261202020000_storage_policies.sql#L7) | Si une promotion copie brouillon vers le bucket public puis échoue à la sauvegarde produit, le catch ne restaure pas cette copie; bucket public donne une voie de lecture directe. Risque déduit, non reproduit. | Enregistrer les copies à compenser et rétablir atomiquement état/objet; ajouter test de panne après copie avant changement statut. | Moyen |
| **Élevée** | [supabase/functions/delete-account/index.ts:55](supabase/functions/delete-account/index.ts#L55), [supabase/functions/delete-account/index.ts:69](supabase/functions/delete-account/index.ts#L69), [supabase/functions/delete-account/index.ts:108](supabase/functions/delete-account/index.ts#L108) | Supprime Auth avant Storage; ne tente de nettoyer que les avatars; retourne `success:true` malgré nettoyage avatar incomplet; files/covers restent dans buckets. | Conserver un état de nettoyage reprenable, supprimer les objets concernés avec parcours paginé/récursif et signaler un état final non ambigu; préciser rétention légale. | Gros |
| **Moyenne** | [src/Pages/auth/SignUp.tsx:181](src/Pages/auth/SignUp.tsx#L181), [supabase/config.toml:26](supabase/config.toml#L26), [README.md:24](README.md#L24) | L’UI attend un OTP; confirmation locale par défaut observée sous forme de lien. Le template `.Token` est seulement une instruction manuelle du README. | Choisir le contrat OTP/lien; configurer/documenter template local et distant, puis tester le parcours UI de bout en bout. | Petit |
| **Moyenne** | [supabase/migrations/20261203030000_public_function_default_acl.sql:5](supabase/migrations/20261203030000_public_function_default_acl.sql#L5) | ACL par défaut durcies seulement pour `postgres`; un test de création par `supabase_admin` n’a pas pu être couvert au rôle local. | Documenter le rôle de migration réel en production et appliquer le REVOKE avec le rôle propriétaire adéquat lors d’une exécution autorisée; valider dans staging. | Moyen |
| **Moyenne** | [tsconfig.json:1](tsconfig.json#L1), [tsconfig.app.json:1](tsconfig.app.json#L1) | `npx tsc --noEmit` retourne 0 au niveau racine mais ne suit pas les références; `npx tsc --noEmit -p tsconfig.app.json` trouve **36 diagnostics**, dont schéma produits, vue manquante et statuts marketplace trop larges. | Ajouter un script explicite typecheck (`tsc -p tsconfig.app.json` et node) et le rendre obligatoire CI. | Petit |
| **Moyenne** | [src/services/orders.service.ts:245](src/services/orders.service.ts#L245) | Le statut paiement n’est pas implémenté; fonction frontend lève toujours une erreur. | Intégrer un backend provider confirmé et tester transitions/idempotence, ou masquer la capacité tant que le provider manque. | Gros |
| **Moyenne** | [README.md:21](README.md#L21), [supabase/config.toml:1](supabase/config.toml#L1) | README demande encore SMTP Resend pour Auth locale alors que le TOML l’a retiré; instructions de déploiement `db push` risquent d’être prises comme procédure courante. | Mettre à jour README selon le contrat local Inbucket et distinguer procédure locale/staging/production. | Petit |
| **Moyenne** | [src/Pages/settings/ProfileInformation.tsx:62](src/Pages/settings/ProfileInformation.tsx#L62) | Page de près de 2 000 lignes sans consommateur trouvé, doublonne probablement les écrans de settings actuels. | Confirmer le graphe d’imports et supprimer/archiver uniquement après validation fonctionnelle. | Petit |
| **Faible** | [vite.config.ts:10](vite.config.ts#L10), [bundle-analysis.html](bundle-analysis.html) | Le build ouvre un visualizer et réécrit un artefact HTML suivi par Git. | Sortir le rapport dans un dossier ignoré/CI temporaire et désactiver l’ouverture automatique hors analyse. | Petit |
| **Faible** | [src/routePages.tsx:20](src/routePages.tsx#L20) | Fallback lazy vide, sans indication de chargement. | Ajouter spinner/texte accessible de chargement. | Petit |
| **Faible** | [src/Pages/marketplace/MarketplacePagination.tsx](src/Pages/marketplace/MarketplacePagination.tsx), [src/utils/stats/index.ts](src/utils/stats/index.ts) | Fichiers vides et exports orphelins. | Supprimer après confirmation par analyseur statique et maintenir les sources de vérité utiles. | Petit |

## 10. À corriger avant tout déploiement

1. Réconcilier le schéma actif avec les fonctionnalités produits (colonnes et vue marketplace) et faire passer le type-check explicite.
2. Corriger la surface de lecture directe `orders` et réévaluer les coordonnées et le total global exposés aux marchands.
3. Implémenter ou désactiver honnêtement inventaire/paiement/checkout; ne pas présenter le stock comme transactionnel avant validation.
4. Tester la promotion des images avec panne au milieu et nettoyer les copies publiques devenues orphelines.
5. Définir un nettoyage de compte reprenable, couvert par des tests Storage en échec; décider rétention et données comptables.
6. Vérifier les règles d’EXECUTE par défaut pour le rôle qui créera les fonctions sur le futur projet.
7. Aligner le template email de confirmation avec l’UI OTP et mettre à jour le README SMTP local.
8. Revoir les logs complets d’erreur des fonctions externes avant production.

## 11. À supprimer ou simplifier

- Confirmer puis retirer l’ancien `App.tsx` vide et les utilitaires/stats/types vides.
- Confirmer puis retirer les composants non importés (notamment `ProfileInformation`, ancienne `StoreSettings`, `MarketplacePagination` et composants marketplace alternatifs).
- Réduire les responsabilités des services de 1 300–1 600 lignes et des pages formulaire/réglages surdimensionnées.
- Centraliser les accès Supabase qui restent dans les pages; garder les erreurs structurées et éviter les valeurs par défaut qui masquent une erreur de chargement.
- Supprimer les anciennes instructions README et distinguer les migrations actives de l’archive historique.
- Déplacer le rapport de bundle généré hors du dépôt suivi.

## 12. Plan de travail priorisé (étapes indépendantes)

1. **Schéma/typecheck** : déclarer explicitement le schéma cible; restaurer les colonnes/relations requises en migration forward-only; régénérer `database.ts`; ajouter `typecheck` CI; corriger les 36 diagnostics.
2. **Frontière commandes/checkout** : décider du modèle invité; réduire les accès `orders`; vérifier champs de vue; connecter le panier au RPC si checkout attendu et ajouter anti-abus.
3. **Stock et paiement** : définir transitions et autorité backend; réaliser transactions atomiques et provider; tests concurrents, callbacks idempotents, retours.
4. **Images/Storage** : tester la copie draft/public avec injection de panne, compensations, visibilité directe et nettoyage historique.
5. **Suppression/rétention** : documenter données conservées; nettoyage Storage paginé/relançable; tests de cascade, commande, abonnement et échec réseau.
6. **Auth et docs** : standardiser OTP vs lien, templates Inbucket/production, rotation et MFA; mettre README/Checklist en cohérence.
7. **Qualité UI** : tests parcours navigateur, états loading/error/empty, instrumentation réseau/rendering et audit accessibilité clavier/contraste.
8. **Hygiène dépôt** : décider des modules orphelins, découper les fichiers volumineux, déplacer l’artefact bundle et ajouter règles de sauvegardes appropriées.

## 13. Ce qui n’a pas pu être vérifié

- Aucune vérification d’un projet Supabase distant, de ses policies, de ses secrets, de la configuration Auth hébergée ou d’un fournisseur de paiement.
- Aucun test navigateur, appareil mobile, mesure Lighthouse/axe, profiler React, test de charge ou test réseau lent.
- Aucun audit npm CVE ou statut « outdated » nécessitant le réseau.
- Pas de build : il réécrirait le fichier suivi `bundle-analysis.html`; l’application TypeScript a déjà 36 erreurs explicites avant build.
- Pas de test bout en bout des Functions email/push contre Resend/Web Push; les secrets de fonctions et `.env.local` n’ont pas été lus.
- Pas de test de suppression interrompue en cours de nettoyage ni de traitement client de `avatarCleanup`.
- La liste de colonnes non lues est une heuristique textuelle; les usages dynamiques/`select("*")` empêchent d’en déduire une suppression sûre.
- Le risque de copie d’image publique laissée après échec d’édition est déduit du code, non provoqué expérimentalement dans cet audit.
- Le scan de secrets couvre des motifs reconnaissables et les 25 derniers commits, pas tous les formats de secrets imaginables ni le contenu des fichiers d’environnement.
