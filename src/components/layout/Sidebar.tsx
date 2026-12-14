import {
  CircleHelp,
  LayoutDashboard,
  PanelLeft,
  PanelLeftClose,
  PlusCircle,
  Search,
  Settings,
  Store,
  Trophy,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink } from "react-router-dom";

import { APP_NAME } from "@/lib/appConfig";
import { t } from "@/lib/locale.fr-TG";
import { prefetchFinanceRoute, prefetchRoute } from "@/lib/routePrefetch";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobile?: boolean;
}

type SidebarItem = {
  label: string;
  icon: React.ElementType;
  path: string;
  end?: boolean;
};

type SidebarGroup = {
  label: string;
  items: SidebarItem[];
};

/* Source unique de la navigation : desktop et mobile lisent la même liste.
   Les libellés viennent de `locale.fr-TG`, jamais du JSX. */
const NAV_GROUPS: SidebarGroup[] = [
  {
    label: t("nav.groupNavigation"),
    items: [
      { label: t("nav.dashboard"), icon: LayoutDashboard, path: "/dashboard/home", end: true },
      { label: t("nav.addProduct"), icon: PlusCircle, path: "/dashboard/products/new" },
      { label: t("nav.catalog"), icon: Store, path: "/dashboard/marketplace" },
    ],
  },
  {
    label: t("nav.groupStore"),
    items: [
      { label: t("nav.store"), icon: Store, path: "/dashboard/store" },
      { label: t("nav.finance"), icon: Wallet, path: "/dashboard/finance" },
      { label: t("nav.leaderboard"), icon: Trophy, path: "/dashboard/leaderboard" },
    ],
  },
  {
    label: t("nav.groupSupport"),
    items: [
      { label: t("nav.settings"), icon: Settings, path: "/dashboard/settings" },
      { label: t("nav.help"), icon: CircleHelp, path: "/dashboard/help" },
    ],
  },
];

/**
 * Les libellés sont déjà résolus en français, la recherche travaille donc sur
 * le texte affiché : accents et casse ignorés.
 */
const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const Sidebar = ({ collapsed, onToggle, mobile = false }: SidebarProps) => {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const isRail = collapsed && !mobile;

  /* « / » place le curseur dans la recherche, comme dans un éditeur. */
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        if (isRail) onToggle();
        window.setTimeout(() => searchRef.current?.focus(), 60);
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [isRail, onToggle]);

  /* Échap ferme le tiroir mobile, vide ou quitte la recherche. */
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (document.activeElement === searchRef.current) {
        setQuery("");
        searchRef.current?.blur();
        return;
      }
      if (mobile) onToggle();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobile, onToggle]);

  /* La recherche filtre réellement les entrées. */
  const groups = useMemo<SidebarGroup[]>(() => {
    const needle = normalize(query.trim());
    if (!needle) return NAV_GROUPS;

    return [
      {
        label: "Résultats",
        items: NAV_GROUPS.flatMap((group) => group.items).filter((item) =>
          normalize(item.label).includes(needle),
        ),
      },
    ];
  }, [query]);

  const handleNavigate = () => {
    setQuery("");
    if (mobile) onToggle();
  };

  return (
    <div
      className={[
        "flex h-full min-h-0 w-full flex-col overflow-hidden bg-[color:var(--vs-color-surface-card)]",
        mobile ? "" : "",
      ].join(" ")}
    >
      {/* EN-TÊTE */}

      <div
        className={[
          "flex h-[var(--vs-size-sidebar-header-height)] shrink-0 items-center gap-[var(--vs-space-2)]",
          isRail ? "justify-center px-[var(--vs-space-1)]" : "justify-between pl-[var(--vs-space-4)] pr-[var(--vs-space-2-5)]",
        ].join(" ")}
      >
        {!isRail && (
          <NavLink
            to="/dashboard/home"
            onClick={handleNavigate}
            className="flex min-w-0 items-center gap-[var(--vs-space-2-5)] rounded-[var(--vs-radius-md)] transition-opacity duration-150 hover:opacity-70"
          >
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span className="truncate text-[length:var(--vs-font-size-14)] font-semibold tracking-tight text-[color:var(--vs-color-text-primary)]">
              {APP_NAME}
            </span>
          </NavLink>
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-label={
            mobile
              ? "Fermer la barre latérale"
              : collapsed
                ? "Ouvrir la barre latérale"
                : "Replier la barre latérale"
          }
          aria-expanded={mobile ? true : !collapsed}
          className="group flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--vs-radius-md)] text-[color:var(--vs-color-text-muted)] transition-colors duration-150 hover:bg-[color:var(--vs-color-state-hover-surface)] hover:text-[color:var(--vs-color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--vs-color-focus-ring)]"
        >
          {mobile ? (
            <X size={17} strokeWidth={1.9} className="pointer-events-none" />
          ) : collapsed ? (
            <PanelLeft size={17} strokeWidth={1.8} />
          ) : (
            <PanelLeftClose size={17} strokeWidth={1.8} />
          )}
        </button>
      </div>

      {/* RECHERCHE */}

      <div
        className={[
          "shrink-0 pb-[var(--vs-space-1)] pt-[var(--vs-space-2)]",
          isRail ? "px-[var(--vs-space-1)]" : "px-[var(--vs-space-2-5)]",
        ].join(" ")}
      >
        {isRail ? (
          <button
            type="button"
            title="Rechercher (/)"
            aria-label={t("nav.searchLabel")}
            onClick={onToggle}
            className="flex h-9 w-full items-center justify-center rounded-[var(--vs-radius-lg)] text-[color:var(--vs-color-text-muted)] transition-colors duration-150 hover:bg-[color:var(--vs-color-state-hover-surface)] hover:text-[color:var(--vs-color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--vs-color-focus-ring)]"
          >
            <Search size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : (
          <div className="group relative">
            <Search
              size={15}
              strokeWidth={1.9}
              aria-hidden="true"
              className="pointer-events-none absolute left-[var(--vs-space-3)] top-1/2 -translate-y-1/2 text-[color:var(--vs-color-text-muted)] transition-colors duration-150 group-focus-within:text-[color:var(--vs-color-text-primary)]"
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t("nav.searchLabel")}
              placeholder={t("nav.search")}
              className="h-9 w-full rounded-[var(--vs-radius-lg)] border border-transparent bg-[color:var(--vs-color-surface-subtle)] pl-[var(--vs-space-8)] pr-[var(--vs-space-8)] text-[length:var(--vs-font-size-13)] text-[color:var(--vs-color-text-primary)] outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-[color:var(--vs-color-text-muted)] hover:bg-[color:var(--vs-color-state-hover-surface)] focus:border-[color:var(--vs-color-primary-200)] focus:bg-[color:var(--vs-color-surface-card)] focus:ring-4 focus:ring-[color:var(--vs-color-primary-600)]/10"
            />
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute right-[var(--vs-space-2)] top-1/2 hidden -translate-y-1/2 items-center rounded-[var(--vs-radius-sm)] border border-[color:var(--vs-color-border-subtle)] bg-[color:var(--vs-color-surface-card)] px-1 font-mono text-[length:var(--vs-font-size-10)] leading-4 text-[color:var(--vs-color-text-muted)] group-focus-within:hidden sm:flex"
            >
              /
            </kbd>
          </div>
        )}
      </div>

      {/* NAVIGATION */}

      <p aria-live="polite" className="sr-only">
        {query.trim()
          ? `${groups[0]?.items.length ?? 0} résultat(s) pour « ${query.trim()} ».`
          : ""}
      </p>

      <div className="mt-[var(--vs-space-3)] min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-[var(--vs-space-2)] pb-[var(--vs-space-3)] [scrollbar-width:thin]">
        {groups.map((group, index) => (
          <nav
            key={group.label}
            aria-label={group.label === "Navigation" ? "Navigation principale" : group.label}
            className={index === 0 ? "" : "mt-[var(--vs-space-5)]"}
          >
            {!isRail && (index > 0 || query.trim() !== "") && (
              <p className="mb-[var(--vs-space-1-5)] px-[var(--vs-space-3)] text-[length:var(--vs-font-size-11)] font-medium text-[color:var(--vs-color-text-muted)]">
                {group.label}
              </p>
            )}

            {group.items.length === 0 ? (
              <p className="px-[var(--vs-space-3)] py-[var(--vs-space-2)] text-[length:var(--vs-font-size-12)] font-medium text-[color:var(--vs-color-text-muted)]">
                Aucun résultat.
              </p>
            ) : (
              <ul className="flex flex-col gap-px">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  /* Le survol télécharge déjà le code : le clic n'attend plus. */
                  const warmRoute = () => {
                    if (item.path === "/dashboard/finance") {
                      prefetchFinanceRoute();
                      return;
                    }
                    prefetchRoute(item.path);
                  };

                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={item.end}
                        title={isRail ? item.label : undefined}
                        aria-label={isRail ? item.label : undefined}
                        onClick={handleNavigate}
                        onMouseEnter={warmRoute}
                        onFocus={warmRoute}
                        className={({ isActive }) =>
                          [
                            "group relative flex h-10 w-full items-center rounded-[var(--vs-radius-lg)] border",
                            "text-[length:var(--vs-font-size-13)] font-medium",
                            "transition-[background-color,border-color,color,box-shadow] duration-200 ease-out",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--vs-color-focus-ring)] focus-visible:ring-offset-1",
                            isRail ? "justify-center px-0" : "gap-[var(--vs-space-3)] pl-[var(--vs-space-3)] pr-[var(--vs-space-2)]",
                            isActive
                              ? "border-[color:var(--vs-color-primary-100)] bg-[linear-gradient(90deg,var(--vs-color-primary-50)_0%,var(--vs-color-neutral-0)_100%)] text-[color:var(--vs-color-text-primary)] shadow-[0_1px_2px_rgba(15,23,42,0.05)]"
                              : "border-transparent text-[color:var(--vs-color-text-secondary)] hover:border-[color:var(--vs-color-border-subtle)] hover:bg-[color:var(--vs-color-state-hover-surface)] hover:text-[color:var(--vs-color-text-primary)]",
                          ].join(" ")
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              size={18}
                              strokeWidth={1.8}
                              aria-hidden="true"
                              className={[
                                "shrink-0 transition-colors duration-200",
                                isActive
                                  ? "text-[color:var(--vs-color-primary-600)]"
                                  : "text-[color:var(--vs-color-text-muted)] group-hover:text-[color:var(--vs-color-text-secondary)]",
                              ].join(" ")}
                            />
                            {!isRail && (
                              <span className="min-w-0 flex-1 truncate">
                                {item.label}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            )}
          </nav>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;
