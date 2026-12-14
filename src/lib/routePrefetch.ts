/**
 * Préchargement du code des pages du tableau de bord.
 *
 * Sans cela, cliquer sur « Finances » téléchargeait le code de la page puis
 * celui du graphique avant de peindre quoi que ce soit : la navigation
 * semblait lente alors que la donnée était souvent déjà en cache.
 *
 * Les `import()` ci-dessous visent les mêmes modules que `routePages` : le
 * bundler les regroupe dans les mêmes fichiers, donc un préchargement réussi
 * est réutilisé tel quel par le routeur.
 */

const ROUTE_CHUNKS: Record<string, () => Promise<unknown>> = {
  "/dashboard/home": () => import("@/Pages/dashboard/Dashboard"),
  "/dashboard/finance": () => import("@/Pages/dashboard/FinancePage"),
  "/dashboard/settings": () => import("@/Pages/settings/Settings"),
  "/dashboard/marketplace": () => import("@/Pages/marketplace/Marketplace"),
  "/dashboard/store": () => import("@/Pages/store/MyStore"),
  "/dashboard/leaderboard": () => import("@/Pages/leaderboard/Leaderboard"),
  "/dashboard/help": () => import("@/Pages/dashboard/HelpPage"),
  "/dashboard/notifications": () => import("@/Pages/dashboard/NotificationsPage"),
  "/dashboard/products/new": () => import("@/Pages/products/ProductsNew"),
};

/** Le graphique Finances tire une bibliothèque lourde : on ne le charge qu'au survol. */
const FINANCE_CHART_CHUNK = () =>
  import("@/Pages/dashboard/finance/FinanceRevenueChart");

const warm = (loader?: () => Promise<unknown>) => {
  void loader?.().catch(() => {
    /* Un préchargement raté n'est pas une erreur utilisateur. */
  });
};

export const prefetchRoute = (path: string) => warm(ROUTE_CHUNKS[path]);

/** Précharge les deux pages les plus visitées, une fois l'interface au repos. */
export const prefetchFrequentRoutes = () => {
  prefetchRoute("/dashboard/finance");
  prefetchRoute("/dashboard/settings");
};

/** Au survol de « Finances » : page + graphique prêts avant le clic. */
export const prefetchFinanceRoute = () => {
  prefetchRoute("/dashboard/finance");
  warm(FINANCE_CHART_CHUNK);
};
