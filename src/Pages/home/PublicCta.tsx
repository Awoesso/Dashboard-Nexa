import { Link } from "react-router-dom";

import Btncomponents from "./Btncomponents";
import { reveal } from "./reveal";

const PublicCta = () => (
  <section
    aria-labelledby="public-cta-title"
    className="my-[var(--vs-space-8)] bg-[color:var(--public-ink)] p-[var(--vs-space-6)] sm:my-[var(--vs-space-12)] sm:p-[var(--vs-space-10)] lg:p-[var(--vs-space-12)]"
  >
    <div
      {...reveal(0)}
      className="flex flex-col items-start justify-between gap-[var(--vs-space-6)] lg:flex-row lg:items-center"
    >
      <div className="max-w-2xl">
        <h2
          id="public-cta-title"
          className="text-[length:var(--vs-font-size-24)] font-semibold leading-[1.15] tracking-tight text-balance text-white sm:text-[length:var(--vs-font-size-36)]"
        >
          Votre boutique peut être en ligne ce soir
        </h2>
        <p className="mt-[var(--vs-space-3)] text-[length:var(--vs-font-size-15)] leading-6 text-white/80">
          Créez votre compte, publiez un premier produit, partagez le lien. Vous
          ajusterez le reste quand vous voudrez.
        </p>
      </div>

      <div className="flex w-full shrink-0 flex-wrap items-center gap-[var(--vs-space-4)] sm:w-auto">
        <Btncomponents to="/signup" label="Créer votre compte" />
        <Link
          to="/signin"
          className="public-link-sweep inline-flex h-11 items-center text-sm font-medium text-white"
        >
          J’ai déjà un compte
        </Link>
      </div>
    </div>
  </section>
);

export default PublicCta;
