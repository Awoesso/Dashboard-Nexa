import {
  Bell,
  CircleHelp,
  LayoutDashboard,
  PackageSearch,
  Settings,
  Store,
  Trophy,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type SidebarNavigationItem = {
  label: string;
  path: string;
  icon: LucideIcon;
  keywords: string[];
  matchChildren?: boolean;
};

export type SidebarNavigationGroup = {
  id: string;
  label: string;
  collapsible?: boolean;
  items: SidebarNavigationItem[];
};

export const sidebarNavigationGroups: SidebarNavigationGroup[] = [
  {
    id: "main",
    label: "Principal",
    items: [
      {
        label: "Tableau de bord",
        path: "/dashboard/home",
        icon: LayoutDashboard,
        keywords: ["accueil", "dashboard", "aperçu"],
      },
      {
        label: "Catalogue",
        path: "/dashboard/marketplace",
        icon: PackageSearch,
        keywords: ["produit", "produits", "marketplace"],
        matchChildren: true,
      },
      {
        label: "Notifications",
        path: "/dashboard/notifications",
        icon: Bell,
        keywords: ["alerte", "alertes", "message", "messages"],
      },
    ],
  },
  {
    id: "seller",
    label: "Espace vendeur",
    collapsible: true,
    items: [
      {
        label: "Ma boutique",
        path: "/dashboard/store",
        icon: Store,
        keywords: ["boutique", "magasin", "store"],
        matchChildren: true,
      },
      {
        label: "Finances",
        path: "/dashboard/finance",
        icon: Wallet,
        keywords: ["revenu", "revenus", "paiement", "paiements"],
      },
      {
        label: "Classement",
        path: "/dashboard/leaderboard",
        icon: Trophy,
        keywords: ["ventes", "performance"],
        matchChildren: true,
      },
    ],
  },
  {
    id: "support",
    label: "Profil et assistance",
    collapsible: true,
    items: [
      {
        label: "Paramètres",
        path: "/dashboard/settings",
        icon: Settings,
        keywords: ["compte", "profil", "sécurité"],
      },
      {
        label: "Aide et FAQ",
        path: "/dashboard/help",
        icon: CircleHelp,
        keywords: ["aide", "support", "faq"],
      },
    ],
  },
];

export const normalizeSidebarQuery = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .trim();

export const filterSidebarNavigation = (query: string) => {
  const normalizedQuery = normalizeSidebarQuery(query);

  if (!normalizedQuery) {
    return sidebarNavigationGroups;
  }

  return sidebarNavigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        normalizeSidebarQuery(
          [group.label, item.label, ...item.keywords].join(" "),
        ).includes(normalizedQuery),
      ),
    }))
    .filter((group) => group.items.length > 0);
};
