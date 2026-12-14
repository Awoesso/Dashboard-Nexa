/**
 * Identité de l'application.
 *
 * Le nom est défini à UN SEUL endroit : la variable d'environnement
 * VITE_APP_NAME (fichier .env.local). Sans variable, le nom par défaut
 * ci-dessous s'applique. Aucun composant ne doit écrire le nom en dur.
 */
const rawName = import.meta.env.VITE_APP_NAME?.trim();

export const APP_NAME = rawName && rawName.length > 0 ? rawName : "VendorShell";

/** Slug technique : identifiants de stockage local, sous-domaine affiché. */
export const APP_SLUG = APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const APP_DESCRIPTION =
  "Créez votre boutique en ligne, publiez vos produits et suivez vos ventes depuis un seul tableau de bord.";

export const APP_TAGLINE = "Vendez en ligne, simplement.";

/** URL publique de l'application (utilisée pour canonical, Open Graph, sitemap). */
export const APP_URL = (import.meta.env.VITE_APP_URL?.trim() || "https://vendorshell.app").replace(/\/$/, "");

export const APP_THEME_COLOR = "#0f172a";
