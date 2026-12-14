import { ChartNoAxesCombined, Package, ReceiptText, Wallet } from "lucide-react";

import { reveal } from "./reveal";

const HIGHLIGHTS = [
  {
    icon: Package,
    title: "Un catalogue clair",
    description: "Produits, prix et stock au même endroit.",
  },
  {
    icon: ReceiptText,
    title: "Des commandes suivies",
    description: "Chaque commande a un statut lisible.",
  },
  {
    icon: Wallet,
    title: "Des encaissements nets",
    description: "Ce qui est affiché, ce qui est réellement encaissé.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Un tableau de bord",
    description: "Vos chiffres du mois, sans jargon comptable.",
  },
];

/**
 * Bandeau de repères sous le hero : quatre promesses concrètes, sans chiffres
 * inventés ni faux témoignages.
 */
const PublicHighlights = () => (
  <section
    aria-label="Ce que VendorShell vous apporte"
    className="grid grid-cols-1 gap-[var(--vs-space-4)] border-y border-[color:var(--public-hairline)] py-[var(--vs-space-6)] sm:grid-cols-2 sm:gap-[var(--vs-space-6)] lg:grid-cols-4"
  >
    {HIGHLIGHTS.map(({ icon: Icon, title, description }, index) => (
      <div
        key={title}
        {...reveal(index)}
        className="group flex min-w-0 items-start gap-[var(--vs-space-3)]"
      >
        <span className="public-card-icon mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[color:var(--public-ink)]">
          <Icon aria-hidden="true" size={20} strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <p className="text-[length:var(--vs-font-size-15)] font-semibold text-[color:var(--public-ink)]">
            {title}
          </p>
          <p className="mt-[var(--vs-space-1)] text-[length:var(--vs-font-size-13)] leading-5 text-[color:var(--public-muted)]">
            {description}
          </p>
        </div>
      </div>
    ))}
  </section>
);

export default PublicHighlights;
