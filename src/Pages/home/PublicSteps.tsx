import PublicSectionHeading from "./PublicSectionHeading";
import { reveal } from "./reveal";

const STEPS = [
  {
    title: "Créez votre boutique",
    description:
      "Un nom, un pays, une devise. Votre espace est prêt, sans installation ni carte bancaire.",
  },
  {
    title: "Ajoutez vos produits",
    description:
      "Photos, prix, stock. Publiez un produit en quelques champs, depuis votre téléphone.",
  },
  {
    title: "Vendez et suivez",
    description:
      "Vos commandes arrivent dans le tableau de bord. Vous savez ce qui est encaissé et ce qui reste en attente.",
  },
];

const PublicSteps = () => (
  <section
    id="comment-ca-marche"
    aria-labelledby="public-steps-title"
    className="scroll-mt-20 border-b border-[color:var(--public-hairline)] py-[var(--vs-space-8)] sm:py-[var(--vs-space-12)]"
  >
    <PublicSectionHeading
      id="public-steps-title"
      eyebrow="Comment ça marche"
      title="Trois étapes, et votre boutique respire"
      description="Pas de configuration technique, pas de module à installer. Vous avancez à votre rythme."
    />

    <ol className="mt-[var(--vs-space-8)] grid grid-cols-1 gap-[var(--vs-space-6)] sm:grid-cols-3 sm:gap-[var(--vs-space-5)]">
      {STEPS.map((step, index) => (
        <li
          key={step.title}
          {...reveal(index)}
          className="public-step flex flex-col gap-[var(--vs-space-3)] pt-[var(--vs-space-4)]"
        >
          <span className="public-step-number font-mono text-[length:var(--vs-font-size-13)] text-[color:var(--public-muted)]">
            0{index + 1}
          </span>
          <h3 className="text-[length:var(--vs-font-size-17)] font-semibold text-[color:var(--public-ink)]">
            {step.title}
          </h3>
          <p className="text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--public-muted)]">
            {step.description}
          </p>
        </li>
      ))}
    </ol>
  </section>
);

export default PublicSteps;
