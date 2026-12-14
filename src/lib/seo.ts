import { APP_DESCRIPTION, APP_NAME, APP_TAGLINE, APP_URL } from "./appConfig";

export type RouteMeta = {
  title: string;
  description: string;
  /** Les pages privées ne doivent jamais être indexées. */
  indexable: boolean;
};

const PRIVATE_PREFIXES = ["/dashboard", "/editeur", "/reset-password"];

const STATIC_META: Record<string, RouteMeta> = {
  "/": {
    title: `${APP_NAME} — ${APP_TAGLINE}`,
    description: APP_DESCRIPTION,
    indexable: true,
  },
  "/centre-juridique": {
    title: "Centre juridique",
    description:
      "Consultez les règles, les engagements et les références juridiques de VendorShell.",
    indexable: true,
  },
  "/signin": {
    title: "Connexion",
    description: `Connectez-vous à votre espace ${APP_NAME}.`,
    indexable: false,
  },
  "/signup": {
    title: "Créer un compte",
    description: `Ouvrez votre boutique en ligne sur ${APP_NAME} en quelques minutes.`,
    indexable: true,
  },
  "/forgot-password": {
    title: "Mot de passe oublié",
    description: "Réinitialisez le mot de passe de votre compte.",
    indexable: false,
  },
};

export const getRouteMeta = (pathname: string): RouteMeta => {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  const exact = STATIC_META[normalized];
  if (exact) return exact;

  if (PRIVATE_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return {
      title: "Espace marchand",
      description: `${APP_NAME} — espace marchand privé.`,
      indexable: false,
    };
  }

  return {
    title: "Page introuvable",
    description: "La page demandée n'existe pas ou a été déplacée.",
    indexable: false,
  };
};

export const formatTitle = (meta: RouteMeta): string =>
  meta.title.includes(APP_NAME) ? meta.title : `${meta.title} · ${APP_NAME}`;

const upsertMeta = (
  attribute: "name" | "property",
  key: string,
  content: string,
) => {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
};

const upsertJsonLd = () => {
  const id = "app-json-ld";
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: APP_NAME,
        url: APP_URL,
        logo: `${APP_URL}/favicon.png`,
        description: APP_DESCRIPTION,
      },
      {
        "@type": "WebSite",
        name: APP_NAME,
        url: APP_URL,
        inLanguage: "fr",
      },
    ],
  });
};

const upsertCanonical = (href: string) => {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = href;
};

/**
 * Applique titre, description, Open Graph et canonical pour la route courante.
 * Fonctionne sans contexte React : elle est branchée sur l'historique.
 */
export const applyDocumentMeta = (pathname: string = window.location.pathname) => {
  const meta = getRouteMeta(pathname);
  const title = formatTitle(meta);
  const url = `${APP_URL}${pathname === "/" ? "/" : pathname}`;

  document.title = title;
  document.documentElement.lang = "fr";

  upsertMeta("name", "description", meta.description);
  upsertMeta("name", "robots", meta.indexable ? "index, follow" : "noindex, nofollow");
  upsertMeta("property", "og:site_name", APP_NAME);
  upsertMeta("property", "og:type", "website");
  upsertMeta("property", "og:title", title);
  upsertMeta("property", "og:description", meta.description);
  upsertMeta("property", "og:url", url);
  upsertMeta("property", "og:image", `${APP_URL}/HeroImage.webp`);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", title);
  upsertMeta("name", "twitter:description", meta.description);
  upsertMeta("name", "twitter:image", `${APP_URL}/HeroImage.webp`);

  upsertCanonical(meta.indexable ? url : `${APP_URL}/`);
  upsertJsonLd();
};

/** Branche la mise à jour des métadonnées sur l'historique du navigateur. */
export const installDocumentMeta = () => {
  applyDocumentMeta();

  window.addEventListener("popstate", () => applyDocumentMeta());

  const { pushState, replaceState } = window.history;

  window.history.pushState = function patchedPushState(
    this: History,
    ...args: Parameters<History["pushState"]>
  ) {
    const result = pushState.apply(this, args);
    applyDocumentMeta();
    return result;
  };

  window.history.replaceState = function patchedReplaceState(
    this: History,
    ...args: Parameters<History["replaceState"]>
  ) {
    const result = replaceState.apply(this, args);
    applyDocumentMeta();
    return result;
  };
};
