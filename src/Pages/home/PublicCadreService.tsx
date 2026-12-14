import {
  Store,
  Palette,
  Package,
  Smartphone,
  ChartNoAxesCombined,
  Wallet,
} from "lucide-react";

import PublicSectionHeading from "./PublicSectionHeading";
import { reveal } from "./reveal";

const reasons = [
  {
    icon: Store,
    title: "Créez votre boutique",
    description:
      "Lancez votre activité et présentez vos produits sans avoir besoin de maîtriser la programmation.",
  },
  {
    icon: Palette,
    title: "Personnalisez votre boutique",
    description:
      "Choisissez un thème et créez une boutique qui reflète votre marque et votre identité.",
  },
  {
    icon: Package,
    title: "Gérez vos produits",
    description:
      "Organisez votre catalogue : prix, stock, photos et description au même endroit.",
  },
  {
    icon: Smartphone,
    title: "Accessible sur tous les écrans",
    description:
      "Vos clients naviguent depuis un téléphone, une tablette ou un ordinateur, sans effort.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Suivez votre activité",
    description:
      "Revenus du mois, produits qui se vendent, commandes en attente : l’essentiel en un écran.",
  },
  {
    icon: Wallet,
    title: "Gardez une longueur d’avance",
    description:
      "Comparez votre mois en cours au précédent et repérez tout de suite ce qui ralentit vos ventes.",
  },
];

const PublicCadreService = () => {
  return (
    <section
      id="fonctionnalites"
      aria-labelledby="public-features-title"
      className="scroll-mt-20 py-[var(--vs-space-8)] sm:py-[var(--vs-space-12)]"
    >
      <PublicSectionHeading
        id="public-features-title"
        eyebrow="Fonctionnalités"
        title="Tout ce qu’il faut pour vendre, rien de superflu"
        description="Chaque écran a un objectif : vous faire gagner du temps et rendre vos chiffres compréhensibles."
      />

      <div className="mt-[var(--vs-space-8)] grid grid-cols-1 gap-[var(--vs-space-4)] sm:grid-cols-2 sm:gap-[var(--vs-space-5)] lg:grid-cols-3">
        {reasons.map(({ icon: Icon, title, description }, index) => (
          <article
            key={title}
            {...reveal((index % 3) + 1)}
            className="public-card flex min-w-0 flex-col gap-[var(--vs-space-4)] border border-[color:var(--public-hairline)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-4)] sm:gap-[var(--vs-space-5)] sm:p-[var(--vs-space-6)]"
          >
            <div className="public-card-icon flex h-11 w-11 items-center justify-center text-[color:var(--public-ink)] sm:h-12 sm:w-12">
              <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
            </div>

            <div className="flex flex-col gap-[var(--vs-space-2)]">
              <h3 className="public-card-title text-[length:var(--vs-font-size-17)] font-semibold text-[color:var(--public-ink)]">
                {title}
              </h3>

              <p className="text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--public-muted)]">
                {description}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default PublicCadreService;
