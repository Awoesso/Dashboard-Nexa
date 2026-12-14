import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight, X } from "lucide-react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";

import Btncomponents from "./Btncomponents";
import { APP_NAME } from "@/lib/appConfig";

const navigationLinks = [
  { label: "Fonctionnalités", href: "#fonctionnalites" },
  { label: "Comment ça marche", href: "#comment-ca-marche" },
  { label: "Vos chiffres", href: "#finances" },
  { label: "Questions", href: "#faq" },
];

const PublicHeader = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      <header
        className={`public-header fixed inset-x-0 top-0 z-80 flex h-17 w-full items-center justify-between border-b border-[color:var(--public-hairline)] bg-[color:var(--vs-color-neutral-0)]/85 px-[var(--vs-space-4)] backdrop-blur-md sm:px-[var(--vs-space-6)] lg:px-[var(--vs-space-12)] ${
          isScrolled ? "is-scrolled" : ""
        }`}
      >
        <div className="flex min-w-0 items-center gap-[var(--vs-space-8)]">
          <Link
            to="/"
            onClick={closeMenu}
            className="relative flex shrink-0 items-center gap-[var(--vs-space-2)] text-[length:var(--vs-font-size-17)] font-semibold text-[color:var(--public-ink)] transition-opacity hover:opacity-70 sm:text-xl"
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

          <nav
            aria-label="Navigation principale"
            className="hidden gap-[var(--vs-space-6)] lg:flex"
          >
            {navigationLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="public-nav-link text-sm text-[color:var(--public-muted)] transition-colors hover:text-[color:var(--public-ink)]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-[var(--vs-space-6)]">
          <div className="hidden items-center gap-[var(--vs-space-6)] lg:flex">
            <Link
              to="/signin"
              className="public-link-sweep whitespace-nowrap text-sm text-[color:var(--public-ink)]"
            >
              Connexion
            </Link>
            <Btncomponents to="/signup" label="Créer ma boutique" />
          </div>

          <button
            type="button"
            aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={isOpen}
            aria-controls="public-mobile-menu"
            onClick={() => setIsOpen((open) => !open)}
            className="relative z-100 flex h-11 w-11 items-center justify-center rounded-[var(--vs-radius-full)] text-[color:var(--public-ink)] transition-transform active:scale-90 lg:hidden"
          >
            <span className="flex">
              {isOpen ? (
                <X size={21} />
              ) : (
                <img
                  src="/Burger.svg"
                  alt=""
                  aria-hidden="true"
                  width={21}
                  height={21}
                />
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
            className="public-menu-enter fixed inset-x-0 bottom-0 top-17 z-1000 overflow-y-auto overscroll-contain bg-[color:var(--vs-color-neutral-0)] text-[color:var(--public-ink)] lg:hidden"
          >
            <div className="mx-auto flex min-h-[calc(100svh-4.25rem)] w-full max-w-7xl flex-col justify-center px-[var(--vs-space-4)] pb-[var(--vs-space-10)] pt-[var(--vs-space-8)] sm:px-[var(--vs-space-8)]">
              <div className="public-menu-row mb-[var(--vs-space-8)]">
                <p className="max-w-sm text-sm leading-6 text-[color:var(--public-muted)]">
                  Accédez à votre espace ou créez votre compte pour commencer.
                </p>
                <div className="mt-[var(--vs-space-5)] flex flex-wrap items-center gap-x-[var(--vs-space-6)] gap-y-[var(--vs-space-3)]">
                  <Link
                    to="/signin"
                    onClick={closeMenu}
                    className="text-sm font-medium text-[color:var(--public-ink)] hover:text-[color:var(--public-ink)]"
                  >
                    Connexion
                  </Link>
                  <Link
                    to="/signup"
                    onClick={closeMenu}
                    className="inline-flex items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)] bg-[color:var(--public-ink)] px-[var(--vs-space-5)] py-[var(--vs-space-3)] text-sm font-medium text-white transition-transform active:scale-[0.97]"
                  >
                    Créer un compte <ArrowUpRight size={16} />
                  </Link>
                </div>
              </div>

              <nav aria-label="Liens du menu" className="flex flex-col">
                {navigationLinks.map((item, index) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    style={{ "--row": index + 1 } as CSSProperties}
                    className="public-menu-row public-menu-link group flex items-center gap-[var(--vs-space-4)] border-b border-[color:var(--public-hairline)] py-[var(--vs-space-4)] text-[length:var(--vs-font-size-24)] font-medium text-[color:var(--public-muted)] hover:text-[color:var(--public-ink)] sm:text-[length:var(--vs-font-size-36)]"
                  >
                    <span className="w-6 shrink-0 text-[length:var(--vs-font-size-12)] font-normal text-[color:var(--public-ink)]/60">
                      0{index + 1}
                    </span>
                    <span className="min-w-0 flex-1">{item.label}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      size={20}
                      className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                    />
                  </a>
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
