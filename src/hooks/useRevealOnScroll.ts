import { useEffect, type RefObject } from "react";

/**
 * Révèle les éléments `[data-reveal]` quand ils entrent dans le viewport.
 *
 * - Une seule observation par élément, puis on la retire : pas de travail au scroll.
 * - `prefers-reduced-motion` ou pas d'IntersectionObserver : tout est affiché
 *   immédiatement, sans transition.
 */
export const useRevealOnScroll = (rootRef: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    if (targets.length === 0) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      targets.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.01 },
    );

    targets.forEach((element) => observer.observe(element));

    /* Filet de sécurité : si aucun élément n'a été révélé (observateur
       indisponible, onglet en arrière-plan), on affiche tout au lieu de
       laisser la page vide. */
    const failSafe = window.setTimeout(() => {
      if (root.querySelector(".is-visible")) return;
      targets.forEach((element) => element.classList.add("is-visible"));
    }, 1500);

    return () => {
      window.clearTimeout(failSafe);
      observer.disconnect();
    };
  }, [rootRef]);
};
