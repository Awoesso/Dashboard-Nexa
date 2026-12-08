import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  LogOut,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

import { UserAuth } from "@/Context/Authcontext";
import AccountSecurityActions from "./AccountSecurityActions";
import Button from "@/components/ui/Button";
import { APP_NAME } from "@/lib/appConfig";

const SecuritySettings = () => {
  const { session, signOut } = UserAuth();

  const [showLogoutModal, setShowLogoutModal] =
    useState(false);

  const [isLoggingOut, setIsLoggingOut] =
    useState(false);

  /* =========================================================
     ESCAPE
  ========================================================= */

  useEffect(() => {
    if (!showLogoutModal) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoggingOut) {
        setShowLogoutModal(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, [showLogoutModal, isLoggingOut]);

  /* =========================================================
     LOGOUT
  ========================================================= */

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);

      await signOut();

      setShowLogoutModal(false);
    } catch (error) {
      console.error("Logout failed:", error);
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <section className="w-full! min-w-0!">
        {/* ===================================================
            HEADER
        =================================================== */}

        <div className="mb-[var(--vs-space-6)]!">
          <div className="flex! items-center! gap-[var(--vs-space-2)]!">
           

            <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">
              Sécurité
            </h2>
          </div>

          <p className="mt-[var(--vs-space-1)]! max-w-xl! text-[length:var(--vs-font-size-10)]! leading-5! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
            Gérez l’accès à votre compte et la session
            active.
          </p>
        </div>

        {/* ===================================================
            SETTINGS
        =================================================== */}

        <div className="divide-y! divide-[color:var(--vs-color-border-default)]! border-y! border-[color:var(--vs-color-border-default)]!">
          {/* =================================================
              ACCOUNT STATUS
          ================================================= */}

          <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-5)]!">
            <div className="flex! min-w-0! items-center! gap-[var(--vs-space-3)]!">
              <div className="flex! h-8! w-8! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-lg)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! text-[color:var(--vs-color-text-secondary)]!">
                <CheckCircle2
                  size={15}
                  strokeWidth={1.9}
                />
              </div>

              <div className="min-w-0!">
                <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
                  Statut du compte
                </p>

                <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! leading-4! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
                  Votre compte {APP_NAME} est authentifié
                  et actif.
                </p>
              </div>
            </div>

            <div className="flex! shrink-0! items-center! gap-[var(--vs-space-1-5)]! text-[length:var(--vs-font-size-9)]! font-semibold! text-[color:var(--vs-color-success-600)]!">
              <span className="h-1.5! w-1.5! rounded-[var(--vs-radius-full)]! bg-[color:var(--vs-color-success-500)]!" />
              Actif
            </div>
          </div>

            <AccountSecurityActions />

          {/* =================================================
              Session actuelle
          ================================================= */}

          <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-4)]! py-[var(--vs-space-5)]!">
            <div className="flex! min-w-0! items-center! gap-[var(--vs-space-3)]!">
              <div className="flex! h-8! w-8! shrink-0! items-center! justify-center! rounded-[var(--vs-radius-lg)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! text-[color:var(--vs-color-text-secondary)]!">
                <Smartphone
                  size={15}
                  strokeWidth={1.9}
                />
              </div>

              <div className="min-w-0!">
                <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
                  Session actuelle
                </p>

                <p className="mt-0.5! max-w-full! truncate! text-[length:var(--vs-font-size-9)]! leading-4! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
                  {session?.user?.email ||
                    "Authenticated user"}
                </p>
              </div>
            </div>

            <span className="shrink-0! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
              Actuelle
            </span>
          </div>

          {/* =================================================
              PROTECTION
          ================================================= */}

          <div className="py-[var(--vs-space-5)]!">
            <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
              <ShieldCheck
                size={15}
                strokeWidth={1.9}
                className="mt-0.5! shrink-0! text-[color:var(--vs-color-text-secondary)]!"
              />

              <div className="min-w-0!">
                <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
                  Account protection
                </p>

                <p className="mt-0.5! max-w-2xl! text-[length:var(--vs-font-size-9)]! leading-4! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
                  L’authentification et les sessions actives
                  sont sécurisées par votre fournisseur
                  d’authentification.
                </p>
              </div>
            </div>
          </div>

          {/* =================================================
              SIGN OUT
          ================================================= */}

          <div className="flex! min-w-0! flex-col! gap-[var(--vs-space-3)]! py-[var(--vs-space-5)]! sm:flex-row! sm:items-center! sm:justify-between!">
            <div className="flex! min-w-0! items-center! gap-[var(--vs-space-3)]!">
             
              <div className="min-w-0!">
                <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]! sm:text-xs!">
                  Déconnexion
                </p>

                <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! leading-4! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
                  Mettre fin à votre session {APP_NAME} sur cet appareil.
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              type="button"
              onClick={() =>
                setShowLogoutModal(true)
              }
              className="w-full! sm:w-auto!"
            >
              <LogOut
                size={13}
                strokeWidth={1.9}
              />

              Se déconnecter
            </Button>
          </div>

        </div>
      </section>

      {/* =====================================================
          LOGOUT MODAL
      ===================================================== */}

      {showLogoutModal && (
        <div
          className="
            fixed!
            inset-0!
            z-[100]!
            flex!
            items-center!
            justify-center!
            bg-[color:var(--vs-color-palette-gray-950)]/40!
            p-[var(--vs-space-4)]!
            backdrop-blur-md!
          "
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
          aria-describedby="logout-modal-description"
          onMouseDown={(event) => {
            if (
              event.target ===
                event.currentTarget &&
              !isLoggingOut
            ) {
              setShowLogoutModal(false);
            }
          }}
        >
          <div
            className="
              w-full!
              max-w-sm!
              overflow-hidden!
              rounded-[var(--vs-radius-2xl)]!
              border!
              border-[color:var(--vs-color-border-default)]!
              bg-[color:var(--vs-color-surface-card)]!
              shadow-[var(--vs-shadow-utility-2xl)]!
              shadow-[color:var(--vs-color-palette-gray-950)]/15!
              animate-in!
              fade-in!
              zoom-in-95!
              duration-150!
            "
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            {/* Modal header */}

            <div className="flex! items-start! justify-between! gap-[var(--vs-space-3)]! p-[var(--vs-space-4)]! sm:p-[var(--vs-space-5)]!">
              <div className="flex! min-w-0! items-start! gap-[var(--vs-space-3)]!">
                
                <div className="min-w-0!">
                  <h3
                    id="logout-modal-title"
                    className="font-heading! text-sm! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]!"
                  >
                    Se déconnecter de {APP_NAME} ?
                  </h3>

                  <p
                    id="logout-modal-description"
                    className="mt-[var(--vs-space-1)]! text-[length:var(--vs-font-size-10)]! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!"
                  >
                    Voulez-vous vraiment mettre fin à votre
                    session actuelle ?
                  </p>
                </div>
              </div>

              {!isLoggingOut && (
                <button
                  type="button"
                  onClick={() =>
                    setShowLogoutModal(false)
                  }
                  aria-label="Fermer"
                  className="
                    flex!
                    h-7!
                    w-7!
                    shrink-0!
                    items-center!
                    justify-center!
                    rounded-[var(--vs-radius-lg)]!
                    text-[color:var(--vs-color-text-muted)]!
                    transition-all!
                    duration-150!
                    hover:bg-[color:var(--vs-color-neutral-100)]!
                    hover:text-[color:var(--vs-color-neutral-700)]!
                    active:scale-95!
                  "
                >
                  <X
                    size={14}
                    strokeWidth={2}
                  />
                </button>
              )}
            </div>

            {/* Modal information */}

            <div className="border-y! border-[color:var(--vs-color-border-subtle)]! bg-[color:var(--vs-color-surface-canvas)]! px-[var(--vs-space-4)]! py-[var(--vs-space-3)]! sm:px-[var(--vs-space-5)]!">
              <div className="flex! items-start! gap-[var(--vs-space-2)]!">
                <AlertTriangle
                  size={13}
                  className="mt-0.5! shrink-0! text-[color:var(--vs-color-text-muted)]!"
                />

                <p className="text-[length:var(--vs-font-size-9)]! leading-relaxed! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
                  Vous devrez vous reconnecter pour
                  accéder à votre tableau de bord.
                </p>
              </div>
            </div>

            {/* Modal actions */}

            <div className="flex! flex-col-reverse! gap-[var(--vs-space-2)]! p-[var(--vs-space-4)]! sm:flex-row! sm:justify-end! sm:p-[var(--vs-space-5)]!">
              <Button
                variant="secondary"
                type="button"
                onClick={() =>
                  setShowLogoutModal(false)
                }
                disabled={isLoggingOut}
                className="w-full! sm:w-auto!"
              >
                Annuler
              </Button>

              <Button
                variant="danger"
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full! sm:w-auto!"
              >
                {isLoggingOut ? (
                  <>
                    <Loader2
                      size={13}
                      className="animate-spin!"
                    />
                    Déconnexion...
                  </>
                ) : (
                  <>
                    <LogOut
                      size={13}
                      strokeWidth={1.9}
                    />
                    Se déconnecter
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SecuritySettings;