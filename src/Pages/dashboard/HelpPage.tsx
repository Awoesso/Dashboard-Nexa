import { Link } from "react-router-dom";

const HelpPage = () => (
  <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6">
    <header>
      <h1 className="text-xl font-semibold text-gray-900">Aide et FAQ</h1>
      <p className="mt-1 text-sm text-gray-600">
        Retrouvez les actions principales pour gérer votre activité.
      </p>
    </header>

    <section className="grid gap-4 md:grid-cols-2" aria-label="Questions fréquentes">
      <article className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">Comment créer ou modifier ma boutique ?</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Ouvrez la page Ma boutique pour compléter les informations de votre boutique.
        </p>
        <Link className="mt-4 inline-flex text-sm font-medium text-blue-800 hover:underline" to="/dashboard/store">
          Ouvrir Ma boutique
        </Link>
      </article>

      <article className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">Comment ajouter un produit ?</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Le formulaire produit permet d’ajouter les prix, le stock, les variantes et les fichiers associés.
        </p>
        <Link className="mt-4 inline-flex text-sm font-medium text-blue-800 hover:underline" to="/dashboard/products/new">
          Ajouter un produit
        </Link>
      </article>

      <article className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">Où gérer mon profil et mes préférences ?</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          Les informations du compte et les réglages de sécurité sont disponibles dans les paramètres.
        </p>
        <Link className="mt-4 inline-flex text-sm font-medium text-blue-800 hover:underline" to="/dashboard/settings">
          Ouvrir les paramètres
        </Link>
      </article>

      <article className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900">Où suivre les commandes et les revenus ?</h2>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          La page Commandes détaille les ventes ; la page Finances résume les paiements reçus.
        </p>
        <Link className="mt-4 inline-flex text-sm font-medium text-blue-800 hover:underline" to="/dashboard/finance">
          Consulter les finances
        </Link>
      </article>
    </section>
  </main>
);

export default HelpPage;
