import {
  ChevronDown,
  Plus,
  Settings,
  LogOut,
  User,
  Menu,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";

import { useEffect, useRef, useState } from "react";
import NotificationCenter from "@/components/Notifications/NotificationCenter";
import { UserAuth } from "@/Context/Authcontext";
import { useProfile } from "@/Context/useProfile";

interface UserMenuPillProps {
  avatarUrl: string | null;
  avatarInitials: string;
  altText?: string;
  className?: string;
}

const UserMenuPill = ({
  avatarUrl,
  avatarInitials,
  altText = "User avatar",
  className = "",
}: UserMenuPillProps) => {
  const [open, setOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  const dropdownRef =
    useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { signOut } = UserAuth();

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
      setOpen(false);
      navigate("/signin", { replace: true });
    } catch (error) {
      console.error("Unable to sign out:", error);
      setSignOutError(
        error instanceof Error
          ? error.message
          : "Impossible de se déconnecter. Réessayez.",
      );
    } finally {
      setIsSigningOut(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (
      event: MouseEvent
    ) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(
          event.target as Node
        )
      ) {
        setOpen(false);
      }
    };

    document.addEventListener(
      "click",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "click",
        handleClickOutside
      );
    };
  }, []);

  return (
    <div
      ref={dropdownRef}
      className="relative! inline-block! text-left!"
    >
      {/* ================= USER BUTTON ================= */}

      <button
        type="button"
        aria-label="Ouvrir le menu du compte"
        aria-expanded={open}
        onClick={() =>
          setOpen((prev) => !prev)
        }
        className={`
          inline-flex!
          h-9!
          items-center!
          gap-[var(--vs-space-1-5)]!
          rounded-[var(--vs-radius-full)]!
          border!
          border-[color:var(--vs-color-border-default)]!
          bg-[color:var(--vs-color-surface-card)]!
          p-[var(--vs-space-1)]!
          pr-[var(--vs-space-1-5)]!
          transition-all!
          hover:border-[color:var(--vs-color-border-strong)]!
          hover:bg-[color:var(--vs-color-surface-subtle)]!
          focus:outline-none!
          focus:ring-2!
          focus:ring-[color:var(--vs-color-warning-500)]/20!

          sm:h-10!
          sm:gap-[var(--vs-space-2)]!
          sm:pr-[var(--vs-space-2)]!

          ${className}
        `}
      >
        {avatarUrl && !avatarLoadFailed ? (
          <img
            src={avatarUrl}
            alt={altText}
            onError={() => setAvatarLoadFailed(true)}
            className="h-7! w-7! rounded-[var(--vs-radius-full)]! object-cover! sm:h-8! sm:w-8!"
          />
        ) : (
          <span className="flex h-7! w-7! items-center! justify-center! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-neutral-100)]! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-600)]! sm:h-8! sm:w-8!">
            {avatarInitials || <User size={16} aria-hidden="true" />}
          </span>
        )}

        <ChevronDown
          size={15}
          className={`
            text-[color:var(--vs-color-text-secondary)]!
            transition-transform!
            duration-200!

            sm:size-[16px]!

            ${open ? "rotate-180!" : ""}
          `}
        />
      </button>

      {/* ================= DROPDOWN ================= */}

      {open && (
        <div
          className="
            absolute!
            right-0!
            z-50!
            mt-[var(--vs-space-2)]!
            w-44!
            origin-top-right!
            rounded-[var(--vs-radius-xl)]!
            border!
            border-[color:var(--vs-color-border-default)]!
            bg-[color:var(--vs-color-surface-card)]!
            p-[var(--vs-space-1-5)]!
            shadow-[var(--vs-shadow-utility-lg)]!
            ring-1!
            ring-[color:var(--vs-color-palette-black)]/5!

            sm:w-48!
          "
        >
          {/* Profile */}

          <Link
            to="/dashboard/settings"
            onClick={() => setOpen(false)}
            className="
              flex!
              w-full!
              items-center!
              gap-[var(--vs-space-2)]!
              rounded-[var(--vs-radius-lg)]!
              px-[var(--vs-space-2-5)]!
              py-[var(--vs-space-2-5)]!
              text-left!
              text-[length:var(--vs-font-size-12)]!
              font-medium!
              text-[color:var(--vs-color-neutral-700)]!
              transition-colors!
              hover:bg-[color:var(--vs-color-neutral-100)]!

              sm:px-[var(--vs-space-3)]!
              sm:text-sm!
            "
          >
            <User
              size={15}
              className="shrink-0! text-[color:var(--vs-color-text-secondary)]!"
            />

            <span>Profil</span>
          </Link>

          {/* Settings */}

          <Link
            to="/dashboard/settings"
            onClick={() => setOpen(false)}
            className="
              flex!
              w-full!
              items-center!
              gap-[var(--vs-space-2)]!
              rounded-[var(--vs-radius-lg)]!
              px-[var(--vs-space-2-5)]!
              py-[var(--vs-space-2-5)]!
              text-left!
              text-[length:var(--vs-font-size-12)]!
              font-medium!
              text-[color:var(--vs-color-neutral-700)]!
              transition-colors!
              hover:bg-[color:var(--vs-color-neutral-100)]!

              sm:px-[var(--vs-space-3)]!
              sm:text-sm!
            "
          >
            <Settings
              size={15}
              className="shrink-0! text-[color:var(--vs-color-text-secondary)]!"
            />

            <span>Paramètres</span>
          </Link>

          <div className="my-[var(--vs-space-1)]! h-px! bg-[color:var(--vs-color-neutral-100)]!" />

          {/* Logout */}

          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className="
              flex!
              w-full!
              items-center!
              gap-[var(--vs-space-2)]!
              rounded-[var(--vs-radius-lg)]!
              px-[var(--vs-space-2-5)]!
              py-[var(--vs-space-2-5)]!
              text-left!
              text-[length:var(--vs-font-size-12)]!
              font-medium!
              text-[color:var(--vs-color-danger-500)]!
              transition-colors!
              hover:bg-[color:var(--vs-color-status-error-surface)]!
              disabled:cursor-wait!
              disabled:opacity-60!

              sm:px-[var(--vs-space-3)]!
              sm:text-sm!
            "
          >
            <LogOut
              size={15}
              className="shrink-0!"
            />

            <span>{isSigningOut ? "Déconnexion…" : "Se déconnecter"}</span>
          </button>
          {signOutError && (
            <p className="px-[var(--vs-space-2-5)] py-[var(--vs-space-2)] text-xs text-[color:var(--vs-color-danger-600)]" role="alert">
              {signOutError}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface NavbarProps {
  onMenuClick?: () => void;
  onAddProduct?: () => void;
  isAddProductOpen?: boolean;
  /**
   * Desktop : le navbar forme une seule surface avec la sidebar, donc pas de
   * filet bas. Mobile : le filet sépare le navbar du contenu.
   */
  flush?: boolean;
}

const Navbar = ({
  onMenuClick,
  onAddProduct,
  isAddProductOpen = false,
  flush = false,
}: NavbarProps) => {
  const { profile } = useProfile();

  return (
    <header
      className={[
        "sticky! top-0! z-30! flex! h-16! w-full! items-center! justify-between! gap-[var(--vs-space-2)]!",
        "bg-[color:var(--vs-color-surface-card)]!",
        "px-[var(--vs-space-3)]! py-[var(--vs-space-2)]!",
        "sm:gap-[var(--vs-space-3)]! sm:px-[var(--vs-space-4)]!",
        "lg:px-[var(--vs-space-5)]!",
        flush ? "" : "border-b! border-[color:var(--vs-color-border-subtle)]!",
      ].join(" ")}
    >
      {/* ================= LEFT SIDE ================= */}

      <div className="flex! min-w-0! items-center! gap-[var(--vs-space-2)]!">

        {/* ================= MOBILE BURGER ================= */}

       <button
  type="button"
  onClick={onMenuClick}
  aria-label="Ouvrir le menu de navigation"
  className="
    group
    flex!
    h-9!
    w-9!
    shrink-0!
    items-center!
    justify-center!
    rounded-[var(--vs-radius-lg)]!
    
  
    text-[color:var(--vs-color-neutral-600)]!
    transition-all!
    duration-200!
    ease-out!


    active:scale-90!

    focus:outline-none!
    focus:ring-2!
    focus:ring-[color:var(--vs-color-primary-500)]/20!

    lg:hidden!
  "
>
  <Menu
    size={18}
    strokeWidth={2}
    className="
      transition-transform!
      duration-200!
      group-hover:scale-105!
    "
  />
</button>

        {/* ================= TITLE ================= */}

        <h1
          className="
            min-w-0!
            truncate!
            app-page-title
            font-semibold!
            text-[color:var(--vs-color-neutral-600)]!
          "
        >
          Tableau de bord
        </h1>
      </div>

      {/* ================= ACTIONS ================= */}

      <div
        className="
          flex!
          shrink-0!
          items-center!
          gap-[var(--vs-space-1-5)]!

          sm:gap-[var(--vs-space-3)]!

          lg:gap-[var(--vs-space-4)]!
        "
      >
        {/* ================= NOTIFICATIONS ================= */}

        <NotificationCenter />

        {/* ================= USER ================= */}

        <UserMenuPill
          key={profile?.avatar_url ?? "no-avatar"}
          avatarUrl={profile?.avatar_url ?? null}
          avatarInitials={[
            profile?.first_name?.trim().charAt(0),
            profile?.last_name?.trim().charAt(0),
          ]
            .filter((initial): initial is string => Boolean(initial))
            .join("")
            .toUpperCase()}
          altText="Photo de profil"
        />

        {/* ================= ADD PRODUCT ================= */}

    
           <button
              type="button"
              onClick={onAddProduct}
              aria-label="Ajouter un produit"
              aria-haspopup="dialog"
              aria-expanded={isAddProductOpen}
              className="
                inline-flex!
                h-9!
                w-10!
                sm:w-auto!
                shrink-0!
                items-center!
                justify-center!
                gap-[var(--vs-space-1-5)]!
                rounded-[var(--vs-radius-full)]!
                bg-[color:var(--vs-color-action-primary-background)]!
                p-0!
                sm:px-[var(--vs-space-3-5)]!
                text-[length:var(--vs-font-size-10)]!
                font-semibold!
                text-[color:var(--vs-color-neutral-0)]!
                transition-all!
                duration-150!
                hover:bg-[color:var(--vs-color-action-primary-background-hover)]!
                active:scale-[0.99]!
                sm:text-[length:var(--vs-font-size-11)]!
              "
            >
              <Plus
                size={16}
                strokeWidth={2}
              />
    
              <span className="hidden sm:inline">Ajouter un produit</span>
            </button>
      </div>
    </header>
  );
};

export default Navbar;