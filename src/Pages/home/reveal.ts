import type { CSSProperties } from "react";

/**
 * Décale l'apparition d'un élément révélé au scroll.
 * La valeur alimente `--reveal-order` (voir `PublicHome.css`).
 */
export const revealStyle = (order = 0): CSSProperties =>
  ({ "--reveal-order": order }) as CSSProperties;

/** Attributs communs d'un élément révélé. */
export const reveal = (order = 0) =>
  ({ "data-reveal": "", style: revealStyle(order) }) as const;
