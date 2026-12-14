import { Link } from "react-router-dom";

import { APP_DESCRIPTION, APP_NAME } from "@/lib/appConfig";

const SECTIONS = [
  {
    title: "Découvrir",
    links: [
      { label: "Comment ça marche", href: "#comment-ca-marche" },
      { label: "Fonctionnalités", href: "#fonctionnalites" },
      { label: "Vos chiffres", href: "#finances" },
      { label: "Encaissements", href: "#paiements" },
    ],
  },
  {
    title: "Questions",
    links: [{ label: "Questions fréquentes", href: "#faq" }],
  },
  {
    title: "Juridique",
    links: [
      { label: "Centre juridique", href: "/centre-juridique" },
      { label: "Charte des acheteurs", href: "/centre-juridique#acheteurs" },
      { label: "Charte des vendeurs", href: "/centre-juridique#vendeurs" },
      { label: "Règles de la plateforme", href: "/centre-juridique#regles" },
      { label: "Conditions d'utilisation", href: "/centre-juridique#conditions" },
      { label: "Abonnements et facturation", href: "/centre-juridique#abonnements" },
      { label: "Paiements et commissions", href: "/centre-juridique#paiements" },
      { label: "Commandes et livraisons", href: "/centre-juridique#livraison" },
      { label: "Annulations et remboursements", href: "/centre-juridique#remboursements" },
      { label: "Confidentialité", href: "/centre-juridique#confidentialite" },
      { label: "Cookies et préférences", href: "/centre-juridique#cookies" },
      { label: "Gérer mes préférences cookies", href: "/centre-juridique#cookie-preferences" },
      { label: "Propriété intellectuelle", href: "/centre-juridique#propriete-intellectuelle" },
      { label: "Textes de loi", href: "/centre-juridique#textes-de-loi" },
    ],
  },
];

const linkClass =
  "public-link-sweep inline-flex py-[var(--vs-space-1)] text-[length:var(--vs-font-size-15)] text-[color:var(--public-muted)] transition-colors hover:text-[color:var(--public-ink)]";

const PublicFooter = () => {
  return (
    <footer className="border-t border-[color:var(--public-hairline)]">
      <div className="mx-auto w-full max-w-7xl px-[var(--vs-space-4)] py-[var(--vs-space-8)] sm:px-[var(--vs-space-6)] sm:py-[var(--vs-space-10)] lg:px-[var(--vs-space-12)]">
        <div className="grid grid-cols-2 gap-x-[var(--vs-space-6)] gap-y-[var(--vs-space-8)] lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))_minmax(0,1fr)]">
          <div className="col-span-2 max-w-sm lg:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-[var(--vs-space-2)] text-[length:var(--vs-font-size-17)] font-semibold text-[color:var(--public-ink)]"
            >
              <img
                src="/favicon.png"
                alt=""
                aria-hidden="true"
                width={32}
                height={32}
                className="h-8 w-8 object-contain"
              />
              {APP_NAME}
            </Link>
            <p className="mt-[var(--vs-space-3)] text-[length:var(--vs-font-size-13)] leading-5 text-[color:var(--public-muted)]">
              {APP_DESCRIPTION}
            </p>
          </div>

          {SECTIONS.map((section) => (
            <nav
              key={section.title}
              aria-label={section.title}
              className={`min-w-0 ${section.title === "Juridique" ? "lg:col-span-2" : ""}`}
            >
              <p className="text-[length:var(--vs-font-size-12)] font-semibold uppercase tracking-[0.12em] text-[color:var(--public-muted)]">
                {section.title}
              </p>
              <ul className={`mt-[var(--vs-space-3)] flex flex-col gap-[var(--vs-space-2)] ${section.title === "Juridique" ? "lg:grid lg:grid-cols-2 lg:gap-x-[var(--vs-space-4)]" : ""}`}>
                {section.links.map((link) => (
                  <li key={link.href}>
                    {link.href.startsWith("#") ? (
                      <a href={link.href} className={linkClass}>
                        {link.label}
                      </a>
                    ) : (
                      <Link to={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <nav aria-label="Compte" className="min-w-0">
            <p className="text-[length:var(--vs-font-size-12)] font-semibold uppercase tracking-[0.12em] text-[color:var(--public-muted)]">
              Compte
            </p>
            <ul className="mt-[var(--vs-space-3)] flex flex-col gap-[var(--vs-space-2)]">
              <li>
                <Link to="/signin" className={linkClass}>
                  Connexion
                </Link>
              </li>
              <li>
                <Link to="/signup" className={linkClass}>
                  Créer un compte
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-[var(--vs-space-8)] flex flex-col gap-[var(--vs-space-2)] border-t border-[color:var(--public-hairline)] pt-[var(--vs-space-6)] text-[length:var(--vs-font-size-13)] text-[color:var(--public-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {APP_NAME}. Tous droits réservés.
          </p>
          <p>Conçu pour les commerçants d’Afrique de l’Ouest.</p>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
