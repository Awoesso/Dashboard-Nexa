import { ArrowRight } from "lucide-react";

import Btncomponents from "./Btncomponents";
import { reveal } from "./reveal";

const POINTS = [
  "Sans installation",
  "Pensé pour le téléphone",
  "Vos données restent privées",
];

const PublicHero = () => {
  return (
    <section className="grid grid-cols-1 items-center gap-[var(--vs-space-6)] py-[var(--vs-space-8)] sm:gap-[var(--vs-space-8)] sm:py-[var(--vs-space-10)] lg:grid-cols-2 lg:gap-[var(--vs-space-12)] lg:py-[var(--vs-space-12)]">
      <div className="flex min-w-0 flex-col items-start gap-[var(--vs-space-5)]">
        <p
          {...reveal(0)}
          className="inline-flex max-w-full items-center gap-[var(--vs-space-2)] rounded-[var(--vs-radius-full)] border border-[color:var(--public-hairline)] px-[var(--vs-space-3)] py-[var(--vs-space-1-5)] text-[length:var(--vs-font-size-13)] text-[color:var(--public-muted)]"
        >
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 shrink-0 rounded-[var(--vs-radius-full)] bg-[color:var(--public-accent)]"
          />
          <span className="min-w-0">
            Boutique en ligne pour l’Afrique de l’Ouest
          </span>
        </p>

        <h1
          {...reveal(1)}
          className="public-hero-title text-[length:var(--vs-font-size-36)] font-semibold leading-[1.05] tracking-tight text-balance text-[color:var(--public-ink)] sm:text-[length:var(--vs-font-size-48)] lg:text-[length:var(--vs-font-size-60)]"
        >
          Votre boutique en ligne, simplement
        </h1>

        <p
          {...reveal(2)}
          className="max-w-xl text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--public-muted)] sm:text-[length:var(--vs-font-size-17)] sm:leading-7"
        >
          Créez votre boutique, présentez vos produits et suivez votre activité
          depuis un espace conçu pour vous accompagner au quotidien — même avec
          une connexion capricieuse.
        </p>

        <div
          {...reveal(3)}
          className="flex w-full flex-wrap items-center gap-[var(--vs-space-4)] sm:w-auto"
        >
          <Btncomponents to="/signup" label="Créer votre compte" />
          <a
            href="#fonctionnalites"
            className="public-link-sweep inline-flex h-11 items-center gap-[var(--vs-space-2)] text-sm font-medium text-[color:var(--public-ink)]"
          >
            Découvrir les fonctionnalités
            <ArrowRight
              aria-hidden="true"
              size={16}
              className="public-link-arrow"
            />
          </a>
        </div>

        <ul
          {...reveal(4)}
          className="flex flex-wrap items-center gap-x-[var(--vs-space-5)] gap-y-[var(--vs-space-2)]"
        >
          {POINTS.map((point) => (
            <li
              key={point}
              className="flex items-center gap-[var(--vs-space-2)] text-[length:var(--vs-font-size-13)] text-[color:var(--public-muted)]"
            >
              <span
                aria-hidden="true"
                className="text-[color:var(--public-accent)]"
              >
                ✓
              </span>
              {point}
            </li>
          ))}
        </ul>
      </div>

      <div data-reveal="scale" className="order-first min-w-0 lg:order-none">
        <img
          src="/HeroImage.webp"
          alt="Aperçu d’une boutique en ligne créée avec VendorShell"
          width={1600}
          height={978}
          fetchPriority="high"
          decoding="async"
          className="h-auto w-full"
        />
      </div>
    </section>
  );
};

export default PublicHero;
