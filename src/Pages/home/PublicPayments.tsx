import { Banknote, Smartphone } from "lucide-react";

import PublicSectionHeading from "./PublicSectionHeading";
import { reveal } from "./reveal";

const CHANNELS = [
  {
    icon: Smartphone,
    title: "Mobile Money",
    description:
      "Flooz, T-Money ou autre portefeuille : chaque commande est classée par moyen de paiement, pour savoir où l’argent arrive vraiment.",
  },
  {
    icon: Banknote,
    title: "Espèces à la livraison",
    description:
      "Le cash n’est compté comme encaissé qu’une fois le colis remis. Les retours restent visibles, jamais fondus dans le chiffre d’affaires.",
  },
];

const PublicPayments = () => (
  <section
    id="paiements"
    aria-labelledby="public-payments-title"
    className="scroll-mt-20 py-[var(--vs-space-8)] sm:py-[var(--vs-space-12)]"
  >
    <PublicSectionHeading
      id="public-payments-title"
      eyebrow="Encaissements"
      title="Ce qui est affiché n’est pas toujours ce qui est encaissé"
      description="Une commande annulée, un colis refusé : le chiffre d’affaires peut mentir. VendorShell sépare les deux, sans vous demander de tenir une comptabilité."
    />

    <div className="mt-[var(--vs-space-8)] grid grid-cols-1 gap-[var(--vs-space-4)] sm:grid-cols-2 sm:gap-[var(--vs-space-5)]">
      {CHANNELS.map(({ icon: Icon, title, description }, index) => (
        <article
          key={title}
          {...reveal(index + 1)}
          className="public-card flex min-w-0 flex-col gap-[var(--vs-space-3)] border border-[color:var(--public-hairline)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:gap-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]"
        >
          <span className="public-card-icon flex h-11 w-11 items-center justify-center text-[color:var(--public-ink)]">
            <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
          </span>
          <h3 className="text-[length:var(--vs-font-size-17)] font-semibold text-[color:var(--public-ink)]">
            {title}
          </h3>
          <p className="text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--public-muted)]">
            {description}
          </p>
        </article>
      ))}
    </div>
  </section>
);

export default PublicPayments;
