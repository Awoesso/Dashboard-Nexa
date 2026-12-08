import { useEffect, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import Btncomponents from "./Btncomponents";
import { APP_NAME } from "@/lib/appConfig";

const navigationLinks = [
  { label: "Produits" },
  { label: "Tarification" },
  { label: "Ressources" },
  { label: "À propos" },
];

const PublicHeader = () => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const closeMenu = () => setIsOpen(false);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-80 flex h-17 w-full items-center justify-between bg-[color:var(--vs-color-neutral-0)]/15 px-[var(--vs-space-4)] backdrop-blur-md sm:px-[var(--vs-space-6)] lg:px-[var(--vs-space-2)]4">
      <div className="flex items-center gap-[var(--vs-space-10)]">
        <Link
          to="/"
          className="relative flex items-center gap-[var(--vs-space-2)] text-xl font-semibold text-[color:var(--vs-color-text-primary)]"
          onClick={closeMenu}
        >
          <img
            src="/favicon.png"
            alt=""
            aria-hidden="true"
            width={32}
            height={32}
            className="h-8 w-8 object-contain"
          />
          {APP_NAME}
        </Link>

        <nav aria-label="Navigation principale" className="hidden gap-[var(--vs-space-8)] lg:flex">
          {navigationLinks.map((item) => (
            <span
              key={item.label}
              className="text-sm text-[color:var(--vs-color-neutral-600)]!"
            >
              {item.label} — Bientôt
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-[var(--vs-space-6)]">
        <div className="hidden items-center gap-[var(--vs-space-6)] lg:flex">
          <Link
            to="/signin"
            className="text-sm hover:text-[color:var(--vs-color-palette-blue-900)]! whitespace-nowrap"
          >
            Connexion
          </Link>
          <Btncomponents to="/signup" label={`Essayez ${APP_NAME} gratuitement`} />
        </div>

        <button
          type="button"
          aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={isOpen}
          aria-controls="public-mobile-menu"
          onClick={() => setIsOpen((open) => !open)}
          className="relative z-100 flex h-11 w-11 items-center justify-center rounded-[var(--vs-radius-full)]   text-[color:var(--vs-color-text-primary)] lg:hidden"
        >
          <span className="flex">
            {isOpen ? (
              <X size={21} />
            ) : (
              <img src="/Burger.svg" alt="" aria-hidden="true" width={21} height={21} />
            )}
          </span>
        </button>
      </div>

      </header>

      {createPortal(
        isOpen ? (
            <div
              id="public-mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Menu principal"
              className="public-menu-enter fixed inset-x-0 bottom-0 top-17 z-1000 overflow-y-auto bg-gradient-to-b from-[color:var(--vs-color-neutral-0)] to-[color:var(--vs-color-neutral-0)]! text-[color:var(--vs-color-palette-black)] lg:hidden"
            >
              <div className="mx-auto flex min-h-[calc(100svh-4.25rem)] w-full max-w-7xl flex-col justify-center px-7 pb-[var(--vs-space-10)] pt-[var(--vs-space-10)] sm:px-[var(--vs-space-12)] lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-[var(--vs-space-2)]0 lg:px-[var(--vs-space-2)]4 lg:py-[var(--vs-space-2)]0">
                <div className="mb-[var(--vs-space-12)] lg:mb-0">
                  <p className="mt-[var(--vs-space-5)] max-w-sm text-sm leading-6 text-[color:var(--vs-color-neutral-600)]">
                    Accédez à votre espace ou créez votre compte pour commencer.
                  </p>
                  <div className="mt-[var(--vs-space-8)] flex flex-wrap items-center gap-x-[var(--vs-space-6)] gap-y-[var(--vs-space-3)]">
                    <Link
                      to="/signin"
                      onClick={closeMenu}
                      className="text-sm font-medium text-[color:var(--vs-color-neutral-700)] hover:text-[color:var(--vs-color-palette-blue-900)]"
                    >
                      Connexion
                    </Link>
                    <Link
                      to="/signup"
                      onClick={closeMenu}
                      className="inline-flex items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)] bg-[color:var(--vs-color-palette-black)] px-[var(--vs-space-5)] py-[var(--vs-space-3)] text-sm font-medium text-[color:var(--vs-color-neutral-0)]! "
                    >
                      Créer un compte <ArrowUpRight size={16} />
                    </Link>
                  </div>
                </div>

                <nav
                  aria-label="Liens du menu"
                  className="flex flex-col"
                >
                    {navigationLinks.map((item, index) => (
                    <div key={item.label}>
                      <span
                        className="group flex items-center gap-[var(--vs-space-5)] border-b border-[color:var(--vs-color-neutral-0)]/15 py-[var(--vs-space-4)] text-3xl font-medium text-[color:var(--vs-color-neutral-600)] sm:text-4xl"
                      >
                        <span className="w-7 text-xs font-normal text-[color:var(--vs-color-palette-black)]/60">
                          0{index + 1}
                        </span>
                        <span className="flex-1">{item.label} — Bientôt</span>
                      </span>
                  </div>
                ))}
              </nav>
              </div>
            </div>
        ) : null,
        document.body,
      )}
    </>
  );
};

export default PublicHeader;