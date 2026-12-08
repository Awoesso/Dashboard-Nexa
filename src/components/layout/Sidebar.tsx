import {
  LayoutDashboard,
  PlusCircle,
  Store,
  Wallet,
  Trophy,
  Settings,
  CircleHelp,
  Search,
  PanelLeftClose,
  PanelLeft,
  X,
} from "lucide-react";
import { useEffect } from "react";
import { NavLink } from "react-router-dom";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobile?: boolean;
}

type SidebarItem = {
  label: string;
  icon: React.ElementType;
  path: string;
};

const Sidebar = ({
  collapsed,
  onToggle,
  mobile = false,
}: SidebarProps) => {
  const primaryItems: SidebarItem[] = [
    {
      label: "Tableau de bord",
      icon: LayoutDashboard,
      path: "/dashboard/home",
    },
    {
      label: "Ajouter un produit",
      icon: PlusCircle,
      path: "/dashboard/products/new",
    },
    
    {
      label: "Catalogue",
      icon: Store,
      path: "/dashboard/marketplace",
    },
  ];

  const creatorItems: SidebarItem[] = [
  {
      label: "Ma boutique",
      icon: Store,
      path: "/dashboard/store",
    },
    {
      label: "Finances",
      icon: Wallet,
      path: "/dashboard/finance",
    },
    {
      label: "Classement",
      icon: Trophy,
      path: "/dashboard/leaderboard",
    },
  ];

  const supportItems: SidebarItem[] = [
    {
      label: "Paramètres",
      icon: Settings,
      path: "/dashboard/settings",
    },
    {
      label: "Aide et FAQ",
      icon: CircleHelp,
      path: "/dashboard/help",
    },
  ];

  /* =====================================================
      ESCAPE MOBILE
  ===================================================== */

  useEffect(() => {
    if (!mobile) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onToggle();
      }
    };

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [mobile, onToggle]);

  /* =====================================================
      NAV ITEMS
  ===================================================== */

  const renderItems = (
    items: SidebarItem[]
  ) => {
    return items.map((item) => {
      const Icon = item.icon;

      return (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.path === "/dashboard/home"}
          title={
            collapsed && !mobile
              ? item.label
              : undefined
          }
          onClick={() => {
            /*
             * Sur mobile, fermer le sidebar
             * après navigation.
             */
            if (mobile) {
              onToggle();
            }
          }}
          className={({ isActive }) => `
            group
            flex!
            w-full!
            cursor-pointer!
            items-center!
            rounded-[var(--vs-radius-lg)]!
            text-left!
            text-[length:var(--vs-font-size-13)]!
            font-semibold!
            transition-all!
            duration-150!
            ease-out!

            ${
              collapsed && !mobile
                ? "h-10! justify-center! px-[var(--vs-space-2)]!"
                : "h-10! gap-[var(--vs-space-3)]! px-[var(--vs-space-3)]!"
            }

            ${
              isActive
                ? "bg-[color:var(--vs-color-surface-nav-active)]! text-[color:var(--vs-color-text-primary)]!"
                : "text-[color:var(--vs-color-text-secondary)]! hover:bg-[color:var(--vs-color-state-hover-surface)]! hover:text-[color:var(--vs-color-text-primary)]!"
            }

            hover:translate-x-0.5!
            active:scale-[0.98]!
          `}
        >
          {({ isActive }) => (
            <>
              <Icon
                size={17}
                strokeWidth={1.9}
                className={`
                  shrink-0!
                  transition-all!
                  duration-150!
                  ease-out!

                  ${
                    isActive
                      ? "text-[color:var(--vs-color-text-primary)]!"
                      : "text-[color:var(--vs-color-text-secondary)]! group-hover:text-[color:var(--vs-color-text-primary)]!"
                  }

                  group-hover:scale-105!
                `}
              />

              {(!collapsed || mobile) && (
                <span className="min-w-0! truncate! text-[length:var(--vs-font-size-13)]! font-semibold!">
                  {item.label}
                </span>
              )}
            </>
          )}
        </NavLink>
      );
    });
  };

  /* =====================================================
      MOBILE SIDEBAR
  ===================================================== */

  if (mobile) {
    return (
      <div className="flex! h-full! w-full! flex-col! overflow-hidden! bg-[color:var(--vs-color-surface-sidebar)]! text-[color:var(--vs-color-text-secondary)]!">
          {/* HEADER */}

          <div
            className="
              flex!
              h-[var(--vs-size-sidebar-header-height)]!
              shrink-0!
              items-center!
              justify-between!
              border-b!
              border-[color:var(--vs-color-border-subtle)]!
              px-[var(--vs-space-4)]!
            "
          >
            <div className="flex! items-center! gap-[var(--vs-space-2-5)]!">
              <img
                src="/favicon.png"
                alt=""
                aria-hidden="true"
                className="
                  h-7!
                  w-7!
                  shrink-0!
                  object-contain!
                "
              />

              <span
                className="
                  font-heading!
                  text-[length:var(--vs-font-size-15)]!
                  font-semibold!
                  tracking-tight!
                  text-[color:var(--vs-color-text-primary)]!
                "
              >
                VendorShell
              </span>
            </div>

            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onToggle();
              }}
              aria-label="Fermer la barre latérale"
              className="
                group
                relative!
                z-[60]!
                flex!
                h-8!
                w-8!
                items-center!
                justify-center!
                rounded-[var(--vs-radius-lg)]!
                text-[color:var(--vs-color-text-muted)]!
                transition-all!
                duration-200!
                hover:bg-[color:var(--vs-color-state-hover-surface)]!
                hover:text-[color:var(--vs-color-text-primary)]!
                active:scale-90!
              "
            >
              <X
                size={17}
                strokeWidth={2}
                className="
                  pointer-events-none!
                  transition-transform!
                  duration-200!
                  group-hover:rotate-90!
                "
              />
            </button>
          </div>

          {/* SEARCH */}

          <div className="shrink-0! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]!">
            <div className="relative!">
              <Search
                size={15}
                strokeWidth={1.9}
                className="
                  absolute!
                  left-3!
                  top-1/2!
                  -translate-y-1/2!
                  text-[color:var(--vs-color-text-muted)]!
                "
              />

              <input
                type="text"
                placeholder="Rechercher..."
                className="
                  h-9!
                  w-full!
                  rounded-[var(--vs-radius-full)]!
                  border!
                  border-[color:var(--vs-color-border-default)]!
                  bg-[color:var(--vs-color-surface-card)]!
                  pl-9!
                  pr-[var(--vs-space-3)]!
                  text-xs!
                  font-semibold!
                  text-[color:var(--vs-color-text-primary)]!
                  outline-none!
                  placeholder:font-medium!
                  placeholder:text-[color:var(--vs-color-text-muted)]!
                  transition-all!
                  duration-150!
                  focus:border-[color:var(--vs-color-border-strong)]!
                  focus:ring-2!
                  focus:ring-[color:var(--vs-color-palette-gray-900)]/5!
                "
              />
            </div>
          </div>

          {/* NAVIGATION */}

          <div
            className="
              mt-[var(--vs-space-5)]!
              min-h-0!
              flex-1!
              overflow-y-auto!
              overflow-x-hidden!
              overscroll-contain!
              px-[var(--vs-space-3)]!
              pb-[var(--vs-space-5)]!
            "
          >
            <nav>
              <div className="mb-[var(--vs-space-2)]! flex! items-center! justify-between! px-[var(--vs-space-2)]!">
                <span
                  className="
                    text-[length:var(--vs-font-size-9)]!
                    font-semibold!
                    uppercase!
                    tracking-[var(--vs-letter-spacing-wide)]!
                    text-[color:var(--vs-color-text-secondary)]!
                  "
                >
                  Primary
                </span>

                <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
                  ^
                </span>
              </div>

              <div className="space-y-0.5!">
                {renderItems(primaryItems)}
              </div>
            </nav>

            <nav className="mt-7!">
              <div className="mb-[var(--vs-space-2)]! flex! items-center! justify-between! px-[var(--vs-space-2)]!">
                <span
                  className="
                    text-[length:var(--vs-font-size-9)]!
                    font-semibold!
                    uppercase!
                    tracking-[var(--vs-letter-spacing-wide)]!
                    text-[color:var(--vs-color-text-secondary)]!
                  "
                >
                  Creator
                </span>

                <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
                  ^
                </span>
              </div>

              <div className="space-y-0.5!">
                {renderItems(creatorItems)}
              </div>
            </nav>

            <nav className="mt-7!">
              <div className="mb-[var(--vs-space-2)]! flex! items-center! justify-between! px-[var(--vs-space-2)]!">
                <span
                  className="
                    text-[length:var(--vs-font-size-9)]!
                    font-semibold!
                    uppercase!
                    tracking-[var(--vs-letter-spacing-wide)]!
                    text-[color:var(--vs-color-text-secondary)]!
                  "
                >
                  Profil et assistance
                </span>

                <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
                  ^
                </span>
              </div>

              <div className="space-y-0.5!">
                {renderItems(supportItems)}
              </div>
            </nav>
          </div>
      </div>
    );
  }

  /* =====================================================
      DESKTOP SIDEBAR
  ===================================================== */

  return (
    <aside
      className={`
        sticky!
        top-0!
        z-40!
        flex!
        h-screen!
        shrink-0!
        flex-col!
        overflow-hidden!
        bg-[color:var(--vs-color-surface-sidebar)]!
        text-[color:var(--vs-color-text-secondary)]!
        transition-[width]!
        duration-200!
        ease-out!

        ${
          collapsed
            ? "w-[68px]!"
            : "w-[260px]!"
        }
      `}
    >
      {/* HEADER */}

      <div
        className={`
          flex!
          h-[var(--vs-size-sidebar-header-height)]!
          shrink-0!
          items-center!
          px-[var(--vs-space-4)]!

          ${
            collapsed
              ? "justify-center!"
              : "justify-between!"
          }
        `}
      >
        <div
          className={`
            flex!
            items-center!

            ${
              collapsed
                ? ""
                : "gap-[var(--vs-space-2-5)]!"
            }
          `}
        >
          {!collapsed && (
            <>
              <img
                src="/favicon.png"
                alt=""
                aria-hidden="true"
                className="
                  h-7!
                  w-7!
                  shrink-0!
                  object-contain!
                "
              />

              <span className="font-heading! text-[length:var(--vs-font-size-15)]! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]!">
                VendorShell
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-label={
            collapsed
              ? "Ouvrir la barre latérale"
              : "Collapse sidebar"
          }
          className="
            group
            cursor-pointer!
            rounded-[var(--vs-radius-lg)]!
            p-[var(--vs-space-1-5)]!
            text-[color:var(--vs-color-text-muted)]!
            transition-all!
            duration-200!
            hover:bg-[color:var(--vs-color-state-hover-surface)]!
            hover:text-[color:var(--vs-color-text-primary)]!
            active:scale-90!
          "
        >
          {collapsed ? (
            <PanelLeft
              size={17}
              className="transition-transform! duration-200! group-hover:scale-105!"
            />
          ) : (
            <PanelLeftClose
              size={17}
              className="transition-transform! duration-200! group-hover:scale-105!"
            />
          )}
        </button>
      </div>

      {/* SEARCH */}

      <div
        className={`
          shrink-0!
          py-[var(--vs-space-3)]!

          ${
            collapsed
              ? "px-[var(--vs-space-3)]!"
              : "px-[var(--vs-space-4)]!"
          }
        `}
      >
        {collapsed ? (
          <button
            type="button"
            title="Rechercher"
            className="
              flex!
              h-10!
              w-full!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-lg)]!
              text-[color:var(--vs-color-text-secondary)]!
              transition-all!
              duration-150!
              hover:bg-[color:var(--vs-color-state-hover-surface)]!
              hover:text-[color:var(--vs-color-text-primary)]!
              active:scale-95!
            "
          >
            <Search
              size={17}
              strokeWidth={1.9}
            />
          </button>
        ) : (
          <div className="relative!">
            <Search
              size={15}
              strokeWidth={1.9}
              className="
                absolute!
                left-3!
                top-1/2!
                -translate-y-1/2!
                text-[color:var(--vs-color-text-muted)]!
              "
            />

            <input
              type="text"
              placeholder="Rechercher..."
              className="
                h-9!
                w-full!
                rounded-[var(--vs-radius-full)]!
                border!
                border-[color:var(--vs-color-border-default)]!
                bg-[color:var(--vs-color-surface-card)]!
                pl-9!
                pr-[var(--vs-space-3)]!
                text-xs!
                font-semibold!
                text-[color:var(--vs-color-text-primary)]!
                outline-none!
                placeholder:font-medium!
                placeholder:text-[color:var(--vs-color-text-muted)]!
                transition-all!
                focus:border-[color:var(--vs-color-border-strong)]!
                focus:ring-2!
                focus:ring-[color:var(--vs-color-palette-gray-900)]/5!
              "
            />
          </div>
        )}
      </div>

      {/* NAVIGATION */}

      <div
        className="
          mt-[var(--vs-space-5)]!
          min-h-0!
          flex-1!
          overflow-y-auto!
          overflow-x-hidden!
          px-[var(--vs-space-3)]!
          pb-[var(--vs-space-4)]!
        "
      >
        {/* PRIMARY */}

        <nav>
          {!collapsed && (
            <div className="mb-[var(--vs-space-2)]! flex! items-center! justify-between! px-[var(--vs-space-2)]!">
              <span
                className="
                  text-[length:var(--vs-font-size-9)]!
                  font-semibold!
                  uppercase!
                  tracking-[var(--vs-letter-spacing-wide)]!
                  text-[color:var(--vs-color-text-secondary)]!
                "
              >
                Primary
              </span>

              <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
                ^
              </span>
            </div>
          )}

          <div className="space-y-0.5!">
            {renderItems(primaryItems)}
          </div>
        </nav>

        {/* CREATOR */}

        <nav className="mt-7!">
          {!collapsed && (
            <div className="mb-[var(--vs-space-2)]! flex! items-center! justify-between! px-[var(--vs-space-2)]!">
              <span
                className="
                  text-[length:var(--vs-font-size-9)]!
                  font-semibold!
                  uppercase!
                  tracking-[var(--vs-letter-spacing-wide)]!
                  text-[color:var(--vs-color-text-secondary)]!
                "
              >
                Creator
              </span>

              <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
                ^
              </span>
            </div>
          )}

          <div className="space-y-0.5!">
            {renderItems(creatorItems)}
          </div>
        </nav>

        {/* PROFILE & SUPPORT */}

        <nav className="mt-7!">
          {!collapsed && (
            <div className="mb-[var(--vs-space-2)]! flex! items-center! justify-between! px-[var(--vs-space-2)]!">
              <span
                className="
                  text-[length:var(--vs-font-size-9)]!
                  font-semibold!
                  uppercase!
                  tracking-[var(--vs-letter-spacing-wide)]!
                  text-[color:var(--vs-color-text-secondary)]!
                "
              >
                Profil et assistance
              </span>

              <span className="text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-text-muted)]!">
                ^
              </span>
            </div>
          )}

          <div className="space-y-0.5!">
            {renderItems(supportItems)}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;