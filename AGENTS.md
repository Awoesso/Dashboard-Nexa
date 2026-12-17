
## Décisions durables (audit & consolidation)

- Nom de l'app : toujours via `APP_NAME` / `APP_SLUG` (`src/lib/appConfig.ts`, variable `VITE_APP_NAME`). Ne jamais écrire le nom en dur.
- Typographie : Geist est chargée par Google Fonts dans `index.html` **et** par `@fontsource-variable/geist`. Ne pas toucher aux tokens de police ni retirer les liens Google Fonts (demande explicite du propriétaire).
- SEO : `src/lib/seo.ts` gère titre/description/canonical/OG/JSON-LD par route ; `noindex` sur `/dashboard`, `/editeur`, `/reset-password`, `/forgot-password`.
- Liens de notification : source unique `src/lib/notificationLinks.ts` (`orderDetailsPath`).
- Écritures client limitées en base (migration `20261210000000`) : `store_orders.order_status` et `notifications.is_read` seulement ; triggers de garde + stock atomique. Tests : `supabase/tests/write_guards.sql`.
- Le projet n'est pas un dépôt Git : ne pas supprimer de fichiers sans accord, la suppression est irréversible.

## Checkout idempotent (migration 20261211000000)

- `create_multivendor_order` accepte `p_idempotency_key uuid` en dernier argument (optionnel : les appels à 6 arguments restent valides).
- Clé générée côté client par `createIdempotencyKey()` (`src/services/orders.service.ts`) et envoyée via `createMultivendorOrder()`. Réutiliser la même clé sur retry.
- Index unique partiel `orders_idempotency_key_key` ; verrou consultatif par clé pour les appels concurrents.
- Rate limiting : table `checkout_rate_limit` (RLS, aucune policy), compteur `check_checkout_rate_limit(5, '1 minute')` par IP hachée (`x-forwarded-for`) ou `auth.uid()`. Erreur `53400` quand la limite est dépassée.
- Tests : `supabase/tests/write_guards.sql`, section 5.

## Performance (connexions lentes)

- Ne jamais laisser `clsx`/`tailwind-merge`/`cva`/`@base-ui` tomber dans le chunk `charts-vendor` : le groupe `ui-vendor` (priorité 40) l'empêche. Vérifier après build que `dist/assets/index-*.js` ne référence pas `charts-vendor`.
- `public/sw.js` : assets hachés cache-first, pages network-first (timeout 4 s), images stale-while-revalidate, jamais Supabase. Incrémenter `VERSION` à chaque changement de stratégie.
- SW enregistré uniquement en production, après `load`.
- `public/_headers` pour le cache HTTP (Netlify/Cloudflare Pages) ; ignoré ailleurs.
- Typographie : ne pas modifier (demande explicite). Double chargement Geist connu et assumé.

## Page Finances (/dashboard/finance)

- Tous les agrégats viennent d'une seule RPC : `public.finance_overview(store_id, days)` (SECURITY DEFINER, `search_path=''`, gated `owns_store`). Ne pas ajouter de requêtes Supabase dans la page.
- « Encaissé » = `finance_is_collected(order_status, payment_status)` : livrée ou payée, jamais annulée/retournée. Cette définition doit rester la seule source de vérité.
- Devise : toujours `stores.currency`, jamais `'XOF'` en dur. `currencyLabel()` affiche FCFA pour XOF.
- `product_costs` contient le coût d'achat privé, séparé de `products` et saisi via `set_product_cost_price` (RPC). RLS propriétaire + MFA ; la marge utilise le coût actuel. Pas dans le formulaire produit : la saisie se fait depuis la carte « Top 5 par marge ».
- `store_product_views` contient seulement un compteur horaire, plafonné à 200 par produit et par heure, purgé après 120 jours ; aucune policy ni donnée visiteur/IP (écriture via `record_product_view`). Sans appels, la carte conversion affiche « — ».
- Graphique : `FinanceRevenueChart` est chargé en `lazy`. Vérifier après build que `dist/assets/index-*.js` ne contient pas `charts-vendor`.
- Rafraîchissement : 5 minutes + retour d'onglet (min. 60 s). Pas de realtime.

## Déploiement de la migration Finances

- La page reste en erreur explicite (`migration_required`) tant que `20261212000000_finance_analytics.sql` n'est pas appliquée sur le projet Supabase. Le message nomme la migration.
- Après application, PostgREST recharge son cache seul ; sinon `notify pgrst, 'reload schema';`.

## Mise en page : aligner toute page dashboard sur le home

- Conteneur racine identique à `Dashboard.tsx` : `min-h-screen bg-canvas px-[var(--vs-spacing-page-inline)] py-[var(--vs-spacing-page-block)]` + `space-y-[var(--vs-space-4)]`. Pas de `max-w-*` ni de `mx-auto` : les marges viennent des tokens de page.
- Cartes : `rounded-[var(--vs-radius-2xl)] border border-border-default bg-surface-card p-[var(--vs-space-3)] sm:p-[var(--vs-space-4)]`, sans `shadow-xs` (le home n'en met pas sur les sections). Exception : la page Finance suit le look de la landing (angles droits, `border-subtle`, `p-4 sm:p-6`).
- Sous-titres de section : classe `app-section-description`, pas de taille de police ad hoc.
- Skeleton : `src/Pages/dashboard/finance/FinanceSkeleton.tsx` reprend le langage du skeleton du home (mêmes cartes, barres `.skeleton`, grille de graphique). En cas de chargement initial, la page retourne le skeleton au lieu d'afficher l'en-tête + placeholders.


## Landing publique (`/`)

- Style : fond blanc, angles droits, `border-subtle`, padding `--vs-space-6`, **pas** de `shadow-*`.
- Sections : `PublicHero`, `PublicHighlights`, `PublicSteps`, `PublicCadreService`, `PublicFinancePreview`, `PublicPayments`, `PublicFaq`, `PublicCta`, `PublicFooter`. Chaque section porte son `id` + `aria-labelledby`, et le titre reçoit le même `id` via `PublicSectionHeading`.
- Ancres du menu : `#fonctionnalites`, `#comment-ca-marche`, `#finances`, `#paiements`, `#faq`. Ne pas remettre de liens « Bientôt ».
- Animations : `useRevealOnScroll` (IntersectionObserver, une seule fois par élément) marque `is-visible` sur les `[data-reveal]`, délais via `--reveal-order` (`reveal(order)` dans `reveal.ts`). Tout est neutralisé par `prefers-reduced-motion`.
- Micro-interactions en CSS pur : `.public-card`, `.public-nav-link`, `.public-link-sweep`, `.public-step`, `.public-mock-bar`, `.public-faq-item`. Aucune librairie d'animation.
- La maquette du tableau de bord reste décorative (`aria-hidden`), sans chiffres réels.
- 360 px : vérifier qu'aucune section ne crée de scroll horizontal (`.public-home { overflow-x: clip }`).

## Couleurs de la landing

- Le noir pur a été abandonné : `.public-home` définit `--public-ink` (#0f172a), `--public-muted` (#475569), `--public-hairline` (#e2e8f0), `--public-accent` (#2563eb) et `--public-accent-soft` (#eff6ff), alignés sur `neutral-900/600/200` et `primary-600/50` du dashboard.
- Ces tokens sont locaux à `.public-home` ; ne pas réutiliser `--vs-color-palette-black` sur la landing.
- Le bleu est réservé aux accents : libellé de section, soulignements, repères d'étape, barre mise en avant de la maquette, états actifs.

## Barre latérale du dashboard

- En-tête : logo + nom + micro-libellé « Espace marchand », bouton replier.
- Recherche : filtre réelle, raccourci `/` quand le focus n'est pas dans un champ, pastille `kbd`.
- Item actif : fond `primary-50`, texte `primary-800`, icône `primary-600`, barre verticale 2 px à gauche (masquée en mode rail).
- Docked, pas flottante : pleine hauteur, `bg-surface-card`, aucun `rounded`, `shadow` ni marge. Grille desktop 272 px / 72 px.
- Coque unie : sidebar et navbar partagent `bg-surface-card` et aucun filet ne les sépare (`Navbar flush`, sidebar sans `border-r`).
- Zone de contenu : `main.dashboard-content` = `bg-canvas`, scroll interne, `rounded-tl-2xl` + `border-l`/`border-t` `border-subtle` sur desktop. C'est le seul coin arrondi de la coque.
- Rangées `h-10`, icône 18 px, libellé en `font-medium` ; actif = dégradé `primary-50` → blanc + bordure `primary-100`.
- Le groupe « Navigation » n'affiche pas de libellé ; les suivants oui.
- Pas de bloc profil dans la sidebar : le compte reste dans la barre du haut (`UserMenuPill`).
- `ChevronUp` décoratif supprimé : plus aucun contrôle inerte dans la sidebar.


## Affichage des montants et états vides

- Tout montant passe par `src/lib/display.ts` (`formatMoney`, `formatVariation`, `formatCount`) : « 25 000 FCFA », espace insécable, jamais le code ISO `XOF`.
- Une valeur inconnue s'affiche « — ». Interdiction de « N/A » (y compris dans `financeFormat.formatPercent`).
- Cartes KPI à zéro : la pastille de variation disparaît, remplacée par une phrase courte (`emptyHint`).
- Titre « Produits les plus vendus » seulement s'il existe au moins une vente ; sinon « Vos produits » + badge « Aucune vente pour l'instant ».
- États vides du dashboard : une phrase utile + un lien vers `/dashboard/store`, jamais « Aucune activité ».


## Textes de l'interface (`locale.fr-TG`)

- Toute chaîne visible du dashboard vient de `src/lib/locale.fr-TG.ts` via `t("clef")`. Ne pas réécrire un libellé en dur dans un composant.
- Interpolation : `t("dashboard.greeting", { name })` avec `{name}` dans le message.
- Ajouter une clé = ajouter une ligne dans `MESSAGES` ; le type `MessageKey` se met à jour seul.
- Rédaction : vouvoiement, « FCFA » jamais « XOF », état vide = une action proposée.
- Les libellés de période (`Aujourd'hui`, `7 jours`…) viennent encore de `dashboard.service.ts`, en français ; à déplacer dans la locale si elles changent.

## Fenêtre « Ajouter un produit »

- `AddProductModal` porte le titre et le sous-titre ; en présentation modale, `ProductsNew` masque son propre en-tête.
- Fermeture : croix, `Échap`, clic sur le fond et bouton « Annuler » passent tous par `requestClose`. Avec une saisie en cours, une barre `alertdialog` propose « Continuer la saisie » / « Fermer sans enregistrer » (pas de `window.confirm`).
- Le focus initial va au premier champ utile, jamais à la croix. `#root` est rendu `inert` et le scroll du body verrouillé tant que la fenêtre est ouverte.
- Ne pas réintroduire de marge sur `--vs-space-0-5` : ce token n'existe pas. La plus petite valeur est `--vs-space-1`.

## Navigation rapide (cache + préchargement)

- `src/lib/queryCache.ts` : cache mémoire par onglet, `isFresh(entry, ttl)` pour servir sans requête. Une écriture (produit créé, déconnexion) appelle `resetCaches()`.
- `src/hooks/useStore.ts` : une seule lecture de la boutique pour toutes les pages, TTL 30 s, cache utilisé comme état initial (pas de squelette au retour).
- `src/hooks/useFinanceAnalytics.ts` : un cache par couple (boutique, période), TTL 60 s, revalidation silencieuse.
- `src/lib/routePrefetch.ts` : `prefetchRoute`, `prefetchFrequentRoutes` (au repos dans `DashboardLayout`), `prefetchFinanceRoute` (survol sidebar).
- Ne pas relancer un chargement dans un `useEffect` de montage si le cache est frais : c'est ce qui rendait le changement de page lent.
