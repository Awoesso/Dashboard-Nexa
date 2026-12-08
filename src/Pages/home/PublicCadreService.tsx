import {
  Store,
  Palette,
  Package,
  Smartphone,
  ChartNoAxesCombined,
  Wallet,
} from "lucide-react";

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
      "Organisez votre catalogue et gérez facilement les informations de vos produits.",
  },
  {
    icon: Smartphone,
    title: "Accessible sur tous les écrans",
    description:
      "Offrez à vos clients une expérience adaptée aux téléphones, tablettes et ordinateurs.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Suivez votre activité",
    description:
      "Retrouvez les informations essentielles de votre boutique dans un tableau de bord centralisé.",
  },
  {
    icon: Wallet,
    title: "Une offre accessible",
    description:
      "Choisissez une formule adaptée à vos besoins et faites évoluer votre activité à votre rythme.",
  },
];

export default function VendorShellReasons() {
  return (
    <section id="fonctionnalites" className="grid grid-cols-1 gap-[var(--vs-space-2)] py-[var(--vs-space-1)]5 sm:grid-cols-2 lg:grid-cols-3">
      {reasons.map(({ icon: Icon, title, description }) => (
        <article
          key={title}
          className="flex flex-col gap-[var(--vs-space-5)] border border-[color:var(--vs-color-border-subtle)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-6)] "
        >
          <div className="flex h-12 w-12 items-center justify-center ">
            <Icon size={25} strokeWidth={1.8} />
          </div>

          <div className="flex flex-col gap-[var(--vs-space-2)]">
            <h2 className="text-[length:var(--vs-font-size-17)] font-semibold text-[color:var(--vs-color-palette-black)]">
              {title}
            </h2>

            <p className="text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--vs-color-neutral-600)]">
              {description}
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
