/**
 * Textes de l'interface — français du Togo (fr-TG).
 *
 * Un seul fichier, volontairement : le projet n'embarque pas encore de
 * bibliothèque i18n. Toute chaîne visible du dashboard doit venir d'ici pour
 * qu'une correction de formulation ne demande qu'une ligne.
 *
 * Règles de rédaction :
 * - vouvoiement, phrases courtes, aucun jargon comptable ;
 * - « FCFA » côté commerçant, jamais « XOF » ;
 * - un état vide propose une action, il ne constate pas le vide.
 */

export const MESSAGES = {
  /* ---------------------------------------------------------------- */
  /* Tableau de bord — en-tête                                         */
  /* ---------------------------------------------------------------- */

  "dashboard.greeting": "Bonjour, {name} !",
  "dashboard.greetingFallback": "Bienvenue !",
  "dashboard.loading": "Chargement du tableau de bord",
  "dashboard.profileError": "Impossible de charger votre profil.",
  "dashboard.dashboardError": "Impossible de charger le tableau de bord.",
  "dashboard.retry": "Réessayer",

  /* ---------------------------------------------------------------- */
  /* Cartes KPI                                                        */
  /* ---------------------------------------------------------------- */

  "stats.sectionTitle": "Résumé de votre activité",
  "stats.earnings": "Revenus totaux",
  "stats.orders": "Commandes",
  "stats.products": "Produits",
  "stats.sales": "Ventes",
  "stats.earningsEmpty": "Aucune vente encaissée",
  "stats.ordersEmpty": "Aucune commande reçue",
  "stats.productsEmpty": "Votre catalogue est vide",
  "stats.salesEmpty": "Rien vendu pour l’instant",
  "stats.changeTitle": "Évolution par rapport à la période précédente",
  "stats.changeUnavailable": "Pas encore de période de comparaison",

  /* ---------------------------------------------------------------- */
  /* Graphique                                                         */
  /* ---------------------------------------------------------------- */

  "chart.title": "Analyses & performances",
  "chart.description": "Comprenez vos revenus et vos commandes",
  "chart.periodLabel": "Période du graphique",
  "chart.legendRevenue": "Revenus",
  "chart.legendOrders": "Commandes",
  "chart.loading": "Mise à jour du graphique…",
  "chart.error": "Impossible de charger le graphique.",
  "chart.emptyTitle": "Vos revenus apparaîtront ici dès votre première vente.",
  "chart.emptyAction": "Partager ma boutique",

  /* ---------------------------------------------------------------- */
  /* Revenus encaissés                                                 */
  /* ---------------------------------------------------------------- */

  "wallet.title": "Revenus encaissés",
  "wallet.totalLabel": "Total des paiements reçus",
  "wallet.pending": "Actualisation…",
  "wallet.error": "Revenus indisponibles",
  "wallet.errorHelp": "Impossible de charger les revenus encaissés.",
  "wallet.retry": "Réessayer",
  "wallet.refreshing": "Actualisation en cours…",
  "wallet.ordersAction": "Consulter les commandes",
  "wallet.lastPayment": "Dernier encaissement",
  "wallet.emptyHint":
    "Votre première vente apparaîtra ici. Partagez le lien de votre boutique sur WhatsApp pour commencer.",

  /* ---------------------------------------------------------------- */
  /* Produits                                                          */
  /* ---------------------------------------------------------------- */

  "products.title": "Vos produits",
  "products.titleWithSales": "Produits les plus vendus",
  "products.noSalesBadge": "Aucune vente pour l’instant",
  "products.empty": "Votre catalogue est vide. Ajoutez un premier produit pour le voir apparaître ici.",
  "products.showAll": "Tout afficher",
  "products.columnProduct": "Produits",
  "products.columnPrice": "Prix",
  "products.columnSales": "Ventes",
  "products.columnRevenue": "Revenus",
  "products.columnStatus": "Statut",

  /* ---------------------------------------------------------------- */
  /* Activité récente                                                  */
  /* ---------------------------------------------------------------- */

  "activity.title": "Activité récente",
  "activity.filterToday": "Aujourd’hui",
  "activity.filterYesterday": "Hier",
  "activity.filterWeek": "Cette semaine",
  "activity.showMore": "Tout afficher",
  "activity.showLess": "Afficher moins",
  "activity.empty": "Votre première commande apparaîtra ici.",
  "activity.emptyPeriod": "Rien sur cette période. Essayez « Cette semaine ».",
  "activity.emptyAction": "Partager ma boutique",
  "activity.justNow": "À l’instant",
  "activity.minutesAgo": "Il y a {count} min",
  "activity.hoursAgo": "Il y a {count} h",
  "activity.daysAgo": "Il y a {count} j",

  /* ---------------------------------------------------------------- */
  /* Navigation                                                        */
  /* ---------------------------------------------------------------- */

  "nav.dashboard": "Tableau de bord",
  "nav.addProduct": "Ajouter un produit",
  "nav.catalog": "Catalogue",
  "nav.store": "Ma boutique",
  "nav.finance": "Finances",
  "nav.leaderboard": "Classement",
  "nav.settings": "Paramètres",
  "nav.help": "Aide et FAQ",
  "nav.search": "Rechercher",
  "nav.searchLabel": "Rechercher dans la navigation",
  "nav.noResults": "Aucun résultat.",
  "nav.groupNavigation": "Navigation",
  "nav.groupStore": "Ma boutique",
  "nav.groupSupport": "Profil et assistance",

  /* ---------------------------------------------------------------- */
  /* Fenêtre « Ajouter un produit »                                    */
  /* ---------------------------------------------------------------- */

  "productForm.modalTitle": "Ajouter un produit",
  "productForm.modalDescription":
    "Décrivez votre article, fixez son prix, puis vérifiez tout avant publication.",
  "productForm.close": "Fermer la fenêtre",
  "productForm.loading": "Ouverture du formulaire…",
  "productForm.discardTitle": "Fermer sans enregistrer ?",
  "productForm.discardHint":
    "Votre produit n’est pas encore enregistré. Les informations saisies seront perdues.",
  "productForm.keepEditing": "Continuer la saisie",
  "productForm.discard": "Fermer sans enregistrer",
  "productForm.created": "Produit enregistré.",
  "productForm.cancel": "Annuler",
  "productForm.actionsLoading": "Chargement des actions produit",
  "productForm.reviewCreate": "Vérifier le produit",
  "productForm.reviewEdit": "Vérifier les modifications",
  "productForm.creating": "Création en cours…",
  "productForm.saving": "Enregistrement…",
} as const;

export type MessageKey = keyof typeof MESSAGES;

export type MessageVars = Record<string, string | number>;

const interpolate = (template: string, vars?: MessageVars): string =>
  vars
    ? template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in vars ? String(vars[name]) : match,
      )
    : template;

/** Récupère un texte de l'interface, avec interpolation `{clef}`. */
export const t = (key: MessageKey, vars?: MessageVars): string =>
  interpolate(MESSAGES[key], vars);
