import { Link } from "react-router-dom";

const HelpPage = () => (
  <main className="mx-auto w-full max-w-5xl space-y-[var(--vs-space-6)] p-[var(--vs-space-4)] sm:p-[var(--vs-space-6)]">
    <header>
      <h1 className="app-page-title">Aide et FAQ</h1>
      <p className="app-page-description mt-[var(--vs-space-1)]">
        Retrouvez les actions principales pour gérer votre activité.
      </p>
    </header>

    <section className="grid gap-[var(--vs-space-4)] md:grid-cols-2" aria-label="Questions fréquentes">
      <article className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-5)]">
        <h2 className="app-subsection-title">Comment créer ou modifier ma boutique ?</h2>
        <p className="app-body-copy mt-[var(--vs-space-2)]">
          Ouvrez la page Ma boutique pour compléter les informations de votre boutique.
        </p>
        <Link className="app-body-copy mt-[var(--vs-space-4)] inline-flex font-medium text-[color:var(--vs-color-action-link-text-active)]!" to="/dashboard/store">
          Ouvrir Ma boutique
        </Link>
      </article>

      <article className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-5)]">
        <h2 className="app-subsection-title">Comment ajouter un produit ?</h2>
        <p className="app-body-copy mt-[var(--vs-space-2)]">
          Le formulaire produit permet d’ajouter les prix, le stock, les variantes et les fichiers associés.
        </p>
        <Link className="app-body-copy mt-[var(--vs-space-4)] inline-flex font-medium text-[color:var(--vs-color-action-link-text-active)]!" to="/dashboard/products/new">
          Ajouter un produit
        </Link>
      </article>

      <article className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-5)]">
        <h2 className="app-subsection-title">Où gérer mon profil et mes préférences ?</h2>
        <p className="app-body-copy mt-[var(--vs-space-2)]">
          Les informations du compte et les réglages de sécurité sont disponibles dans les paramètres.
        </p>
        <Link className="app-body-copy mt-[var(--vs-space-4)] inline-flex font-medium text-[color:var(--vs-color-action-link-text-active)]!" to="/dashboard/settings">
          Ouvrir les paramètres
        </Link>
      </article>

      <article className="rounded-[var(--vs-radius-2xl)] border border-[color:var(--vs-color-border-default)] bg-[color:var(--vs-color-surface-card)] p-[var(--vs-space-5)]">
        <h2 className="app-subsection-title">Où suivre les commandes et les revenus ?</h2>
        <p className="app-body-copy mt-[var(--vs-space-2)]">
          La page Commandes détaille les ventes ; la page Finances résume les paiements reçus.
        </p>
        <Link className="app-body-copy mt-[var(--vs-space-4)] inline-flex font-medium text-[color:var(--vs-color-action-link-text-active)]!" to="/dashboard/finance">
          Consulter les finances
        </Link>
      </article>
    </section>
  </main>
);

export default HelpPage;
