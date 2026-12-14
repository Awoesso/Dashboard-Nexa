import type { CSSProperties } from "react";

import PublicSectionHeading from "./PublicSectionHeading";
import { reveal } from "./reveal";

const POINTS = [
  {
    title: "Un seul chiffre qui compte : l’encaissé",
    description:
      "Une commande annulée ou retournée n’est jamais comptée comme revenu. Le cash à la livraison n’est acquis qu’à la remise du colis.",
  },
  {
    title: "Deux classements, pas un",
    description:
      "Le produit qui rapporte le plus n’est pas toujours celui qui rapporte le plus de marge. Vous voyez les deux.",
  },
  {
    title: "Les points qui coûtent de l’argent",
    description:
      "Commandes en attente depuis plus de 48 h, produits en rupture qui se vendaient bien : ils remontent d’eux-mêmes.",
  },
];

/* Hauteurs fixes : la maquette garde la même silhouette à chaque rendu. */
const SPARK = [42, 60, 34, 72, 50, 66, 44];
const BARS = [34, 50, 42, 64, 56, 74, 52, 78, 62, 70, 54, 82];

/**
 * Aperçu stylisé du tableau de bord.
 *
 * Volontairement sans valeurs chiffrées : c’est une maquette de mise en page,
 * pas une capture de données réelles. Les barres poussent à l’apparition.
 */
const FinanceMock = () => (
  <div
    aria-hidden="true"
    data-reveal="scale"
    className="min-w-0 border border-[color:var(--public-hairline)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-3)] sm:p-[var(--vs-space-6)]"
  >
    <div className="flex items-center justify-between gap-[var(--vs-space-3)]">
      <div className="h-3 w-24 rounded-[var(--vs-radius-full)] bg-[color:var(--public-hairline)] sm:w-28" />
      <div className="h-6 w-14 rounded-[var(--vs-radius-full)] bg-[color:var(--public-hairline)] sm:w-16" />
    </div>

    <div className="mt-[var(--vs-space-4)] grid grid-cols-2 gap-[var(--vs-space-2)] sm:mt-[var(--vs-space-5)] sm:gap-[var(--vs-space-3)]">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className="border border-[color:var(--public-hairline)] p-[var(--vs-space-2)] sm:p-[var(--vs-space-3)]"
        >
          <div className="h-2 w-12 rounded-[var(--vs-radius-full)] bg-[color:var(--public-hairline)] sm:w-16" />
          <div className="mt-[var(--vs-space-2)] h-3.5 w-16 rounded-[var(--vs-radius-full)] bg-[color:var(--public-soft)] sm:h-4 sm:w-20" />
          <div className="mt-[var(--vs-space-2)] flex h-6 items-end gap-1 sm:mt-[var(--vs-space-3)]">
            {SPARK.map((height, bar) => (
              <div
                key={bar}
                className="public-mock-spark flex-1 bg-[color:var(--public-soft)]"
                style={{ height: `${height}%`, "--bar": bar } as CSSProperties}
              />
            ))}
          </div>
        </div>
      ))}
    </div>

    <div className="mt-[var(--vs-space-4)] border-t border-[color:var(--public-hairline)] pt-[var(--vs-space-3)] sm:pt-[var(--vs-space-4)]">
      <div className="flex h-20 items-end gap-[3px] sm:gap-1.5">
        {BARS.map((height, index) => (
          <div
            key={index}
            className={`public-mock-bar flex-1 ${index === BARS.length - 1 ? "bg-[color:var(--public-accent)]" : "bg-[color:var(--public-ink)]/80"}`}
            style={{ height: `${height}%`, "--bar": index } as CSSProperties}
          />
        ))}
      </div>
    </div>
  </div>
);

const PublicFinancePreview = () => (
  <section
    id="finances"
    aria-labelledby="public-finance-title"
    className="scroll-mt-20 border-y border-[color:var(--public-hairline)] py-[var(--vs-space-8)] sm:py-[var(--vs-space-12)]"
  >
    <div className="grid grid-cols-1 items-start gap-[var(--vs-space-6)] sm:gap-[var(--vs-space-8)] lg:grid-cols-2 lg:gap-[var(--vs-space-12)]">
      <div className="min-w-0">
        <PublicSectionHeading
          id="public-finance-title"
          eyebrow="Vos chiffres"
          title="Combien j’ai encaissé, qu’est-ce qui se vend, où part l’argent"
          description="La page Finances répond à ces trois questions en quelques secondes, sans bilan comptable ni TVA."
        />

        <ul className="mt-[var(--vs-space-6)] flex flex-col gap-[var(--vs-space-4)] sm:gap-[var(--vs-space-5)]">
          {POINTS.map((point, index) => (
            <li
              key={point.title}
              {...reveal(index + 1)}
              className="border-l-2 border-[color:var(--public-ink)] pl-[var(--vs-space-4)]"
            >
              <p className="text-[length:var(--vs-font-size-15)] font-semibold text-[color:var(--public-ink)]">
                {point.title}
              </p>
              <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--public-muted)]">
                {point.description}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <FinanceMock />
    </div>
  </section>
);

export default PublicFinancePreview;
