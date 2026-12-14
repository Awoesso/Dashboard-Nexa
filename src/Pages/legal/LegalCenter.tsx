import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Cookie,
  CreditCard,
  FileCheck2,
  Handshake,
  LockKeyhole,
  PackageCheck,
  Scale,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { APP_NAME } from "@/lib/appConfig";
import "./LegalCenter.css";

type LegalDocument = {
  id: string;
  label: string;
  title: string;
  intro: string;
  icon: LucideIcon;
  paragraphs?: string[];
  points?: string[];
  note?: string;
};

const PERSONAL_DATA_LAW_URL =
  "https://ancy.gouv.tg/wp-content/uploads/2024/11/Loi_2019-014_relative_a_la_protection_des_donnees_a_caractere_personnel.pdf";

const DOCUMENTS: LegalDocument[] = [
  {
    id: "acheteurs",
    label: "Acheteurs",
    title: "Charte des acheteurs",
    intro:
      "VendorShell souhaite offrir aux acheteurs un environnement de commerce en ligne clair et sécurisé.",
    icon: Users,
    paragraphs: [
      "Les acheteurs fournissent des informations exactes, respectent les vendeurs et utilisent les moyens de paiement proposés dans les conditions affichées.",
      "Avant toute commande, l'acheteur doit pouvoir consulter les caractéristiques du produit, son prix, les informations utiles sur le vendeur et les conditions de livraison.",
      "En cas de problème, l'acheteur peut contacter le vendeur puis, si nécessaire, déposer une réclamation auprès de VendorShell.",
    ],
  },
  {
    id: "vendeurs",
    label: "Vendeurs",
    title: "Charte des vendeurs",
    intro:
      "Chaque vendeur reste responsable de son activité commerciale et des informations qu'il publie.",
    icon: Store,
    paragraphs: [
      "Le vendeur est responsable des produits proposés, de l'exactitude de ses annonces, du traitement de ses commandes et du respect de ses obligations légales.",
      "Il fournit des informations exactes, traite les acheteurs avec respect et ne propose aucun produit illégal, contrefait, volé ou frauduleux.",
      "Le vendeur doit respecter les règles applicables à son activité et conserver les justificatifs nécessaires à sa gestion.",
    ],
  },
  {
    id: "regles",
    label: "Règles de la plateforme",
    title: "Règles de la plateforme",
    intro:
      "Chaque utilisateur contribue à un espace sûr, honnête et respectueux des autres.",
    icon: ShieldCheck,
    points: [
      "Ne pas publier de contenus ou proposer de produits illégaux, trompeurs, contrefaits, volés ou dangereux.",
      "Ne pas usurper une identité, manipuler des commandes, détourner le service ou compromettre la sécurité de la plateforme.",
      "Respecter les droits des acheteurs, des vendeurs et des titulaires de propriété intellectuelle.",
    ],
    paragraphs: [
      "En cas de manquement, VendorShell peut prendre une mesure proportionnée : avertissement, restriction de certaines fonctions, suspension temporaire ou fermeture du compte.",
      "Une intervention immédiate peut être nécessaire en présence d'un risque sérieux, d'une fraude présumée ou d'une activité illégale. Les mesures doivent tenir compte des informations disponibles et des règles applicables.",
    ],
  },
  {
    id: "conditions",
    label: "Conditions d'utilisation",
    title: "Conditions d'utilisation",
    intro:
      "Cette rubrique présente les principes d'utilisation du service. Les mentions d'identification de l'exploitant doivent être complétées et validées avant publication définitive.",
    icon: FileCheck2,
    paragraphs: [
      "L'accès à VendorShell permet notamment de gérer un compte, une boutique et les informations associées. Les utilisateurs sont responsables de la sécurité de leurs accès et de l'exactitude des informations fournies.",
      "Le rôle contractuel de VendorShell dans les ventes conclues entre acheteurs et vendeurs dépend du modèle d'exploitation retenu. Il ne faut pas présumer que VendorShell est le vendeur, le transporteur ou le détenteur des fonds.",
      "Les conditions définitives, les coordonnées de l'exploitant et les modalités de réclamation sont à compléter après validation juridique.",
    ],
    note:
      "Exploitant, forme juridique, adresse, immatriculation et contact officiel : à compléter.",
  },
  {
    id: "abonnements",
    label: "Abonnements",
    title: "Abonnements et facturation",
    intro:
      "Une période d'essai de 14 jours est prévue pour les vendeurs à compter de leur inscription.",
    icon: CreditCard,
    paragraphs: [
      "À la fin de la période d'essai, un abonnement payant sera nécessaire pour continuer à exploiter une boutique, selon les modalités présentées avant toute souscription.",
      "Les tarifs, les fonctionnalités de chaque formule et le mode de facturation sont à compléter. Aucun renouvellement automatique n'est annoncé tant que ce fonctionnement n'est pas défini et activé.",
      "En l'absence d'abonnement à la fin de l'essai, la boutique peut être temporairement suspendue. La conservation des données et des anciennes commandes doit respecter les règles applicables.",
      "Une résiliation prend effet à la fin de la période déjà payée, selon les conditions qui seront communiquées au vendeur.",
    ],
    note: "Tarifs et modalités de facturation : à compléter.",
  },
  {
    id: "paiements",
    label: "Paiements",
    title: "Paiements et commissions",
    intro:
      "Les paiements sont traités selon les moyens et les prestataires effectivement disponibles sur VendorShell.",
    icon: CreditCard,
    paragraphs: [
      "Les éventuels frais et commissions doivent être communiqués clairement avant leur application. Aucune commission non annoncée et non acceptée ne doit être appliquée.",
      "VendorShell ne doit pas être présenté comme détenteur des fonds. Le rôle de chaque prestataire et le parcours de paiement doivent être précisés lorsque ces choix sont confirmés.",
    ],
    note:
      "Prestataire de paiement, taux de commission et délais de versement : à compléter.",
  },
  {
    id: "livraison",
    label: "Commandes & livraison",
    title: "Commandes et livraisons",
    intro:
      "Le vendeur est responsable du traitement de ses commandes et de l'exactitude des informations relatives à ses produits.",
    icon: PackageCheck,
    paragraphs: [
      "La livraison peut être organisée directement par le vendeur ou réalisée avec un partenaire proposé par VendorShell lorsque ce service est disponible.",
      "Les délais, frais, zones couvertes et modalités de remise doivent être communiqués à l'acheteur avant la validation de sa commande.",
      "Le vendeur tient l'acheteur informé de tout changement important concernant la disponibilité ou l'acheminement de la commande.",
    ],
    note: "Zones desservies, transporteurs et délais contractuels : à confirmer.",
  },
  {
    id: "remboursements",
    label: "Remboursements",
    title: "Annulations et remboursements",
    intro:
      "Toute demande est examinée selon les circonstances, les justificatifs disponibles, les conditions de vente et les droits prévus par la législation applicable.",
    icon: Handshake,
    paragraphs: [
      "L'acheteur peut contacter le vendeur afin de rechercher une solution. VendorShell peut faciliter les échanges et intervenir dans le traitement des réclamations relevant de son rôle de plateforme.",
      "Les modalités de remboursement dépendent du moyen de paiement, du prestataire concerné et de la situation de la commande. Aucun délai non confirmé n'est promis ici.",
      "Aucune disposition de cette rubrique ne supprime un droit impératif reconnu à l'acheteur par la loi.",
    ],
  },
  {
    id: "confidentialite",
    label: "Confidentialité",
    title: "Politique de confidentialité",
    intro:
      "VendorShell utilise les données nécessaires au fonctionnement du service, à la gestion des comptes, des boutiques, des commandes, de la sécurité et de l'assistance.",
    icon: LockKeyhole,
    paragraphs: [
      "Selon les fonctionnalités utilisées, ces informations peuvent concerner le compte, les coordonnées, la boutique, les produits, les commandes et les échanges avec l'assistance. Les finalités détaillées, les durées de conservation et les destinataires doivent être documentés avant la mise en ligne définitive de la politique.",
      "Les données personnelles ne sont pas vendues à des tiers. Lorsque cela est possible, les statistiques sont produites à partir de données agrégées ou anonymisées.",
      "Les utilisateurs doivent recevoir une information claire sur les traitements réalisés et sur les droits dont ils disposent. Le contact chargé de recevoir les demandes relatives aux données est à compléter.",
    ],
    note:
      "Responsable de traitement, contact, durées de conservation et procédure d'exercice des droits : à compléter et faire vérifier.",
  },
  {
    id: "cookies",
    label: "Cookies",
    title: "Politique relative aux cookies",
    intro:
      "Cette politique explique les cookies et technologies similaires susceptibles d'être utilisés sur VendorShell, ainsi que les moyens de gérer vos choix.",
    icon: Cookie,
  },
  {
    id: "propriete-intellectuelle",
    label: "Propriété intellectuelle",
    title: "Propriété intellectuelle",
    intro:
      "Les vendeurs conservent leurs droits sur les contenus qu'ils publient, sous réserve des droits de tiers.",
    icon: BookOpen,
    paragraphs: [
      "Pour permettre le fonctionnement de la plateforme, le vendeur autorise VendorShell, de manière non exclusive et limitée, à héberger, stocker, afficher et adapter techniquement les contenus publiés.",
      "Cette autorisation ne permet pas une réutilisation promotionnelle indépendante des contenus sans base juridique ou autorisation appropriée.",
      "Chaque utilisateur doit disposer des droits nécessaires sur les textes, images, marques et autres contenus qu'il met en ligne.",
    ],
  },
  {
    id: "textes-de-loi",
    label: "Textes de loi",
    title: "Textes de loi et cadre réglementaire",
    intro:
      "VendorShell s'inscrit dans le respect des règles applicables aux activités numériques et commerciales. Ces références officielles aident à comprendre le cadre réglementaire ; elles ne certifient pas la conformité de VendorShell.",
    icon: Scale,
  },
];

const LAW_REFERENCES = [
  {
    title: "Loi n° 2019-014 du 29 octobre 2019",
    subtitle: "Relative à la protection des données à caractère personnel",
    relevance:
      "Cette loi concerne le cadre de protection des données personnelles. Elle est pertinente pour l'information sur les données associées aux comptes, boutiques, commandes et demandes d'assistance.",
    url: PERSONAL_DATA_LAW_URL,
    source: "Agence Nationale de la Cybersécurité (ANCy)",
  },
  {
    title: "Loi n° 2017-007 du 22 juin 2017",
    subtitle: "Relative aux transactions électroniques",
    relevance:
      "Elle porte sur le cadre des transactions électroniques, en lien avec la conclusion et les échanges associés aux opérations commerciales en ligne.",
    url: "https://ancy.gouv.tg/wp-content/uploads/2024/11/Loi_2017-007_relative_aux_transactions_electroniques-1.pdf",
    source: "Agence Nationale de la Cybersécurité (ANCy)",
  },
  {
    title: "Décret n° 2018-062/PR du 21 mars 2018",
    subtitle:
      "Portant réglementation des transactions et services électroniques au Togo",
    relevance:
      "Ce décret précise le cadre réglementaire des transactions et services électroniques au Togo. Il est pertinent pour l'activité de service en ligne.",
    url: "https://ancy.gouv.tg/wp-content/uploads/2024/11/Decret_2018_062_PR_portant_reglementation_des_transactions_services_electronique.pdf",
    source: "Agence Nationale de la Cybersécurité (ANCy)",
  },
  {
    title: "Loi n° 2018-026 du 7 décembre 2018",
    subtitle: "Sur la cybersécurité et la lutte contre la cybercriminalité",
    relevance:
      "Elle concerne le cadre de la cybersécurité et de la lutte contre la cybercriminalité. L'ANCy référence également la loi n° 2022-009 comme texte modificatif.",
    url: "https://ancy.gouv.tg/wp-content/uploads/2022/02/Loi_n2018-026_du_07_decembre_2018_cybersecurite_et_cybercriminalite.pdf",
    source: "Agence Nationale de la Cybersécurité (ANCy)",
    amendment: {
      label: "Voir la loi n° 2022-009 modificative",
      url: "https://ancy.gouv.tg/wp-content/uploads/2025/06/Loi-n%C2%B0-2022-009-portant-modification-de-la-loi-n%C2%B0-2018-026-du-07-decembre-sur-la-cybersecurite-et-la-lutte-.pdf",
    },
  },
];

type OptionalCookiePreferences = {
  preferences: boolean;
  analytics: boolean;
  advertising: boolean;
};

const DEFAULT_COOKIE_PREFERENCES: OptionalCookiePreferences = {
  preferences: false,
  analytics: false,
  advertising: false,
};

const OPTIONAL_COOKIE_CATEGORIES: {
  id: keyof OptionalCookiePreferences;
  label: string;
  description: string;
}[] = [
  {
    id: "preferences",
    label: "Cookies de préférences",
    description: "Mémoriser certains choix de navigation.",
  },
  {
    id: "analytics",
    label: "Cookies analytiques",
    description:
      "Comprendre la fréquentation et améliorer les fonctionnalités, si cette mesure est mise en place.",
  },
  {
    id: "advertising",
    label: "Cookies publicitaires",
    description:
      "Permettre certaines fonctions publicitaires, si elles sont mises en place.",
  },
];

const COOKIE_CHOICE_KEY = "vendorshell-cookie-choice-v1";

const isOptionalCookiePreferences = (
  value: unknown,
): value is OptionalCookiePreferences =>
  typeof value === "object" &&
  value !== null &&
  "preferences" in value &&
  typeof value.preferences === "boolean" &&
  "analytics" in value &&
  typeof value.analytics === "boolean" &&
  "advertising" in value &&
  typeof value.advertising === "boolean";

const readCookiePreferences = () => {
  try {
    const savedChoice = window.localStorage.getItem(COOKIE_CHOICE_KEY);
    if (!savedChoice || savedChoice === "necessary-only") {
      return { preferences: DEFAULT_COOKIE_PREFERENCES, message: "" };
    }
    if (savedChoice === "all") {
      return {
        preferences: {
          preferences: true,
          analytics: true,
          advertising: true,
        },
        message: "",
      };
    }

    const parsedChoice: unknown = JSON.parse(savedChoice);
    if (isOptionalCookiePreferences(parsedChoice)) {
      return { preferences: parsedChoice, message: "" };
    }

    return {
      preferences: DEFAULT_COOKIE_PREFERENCES,
      message: "Les préférences enregistrées sont illisibles.",
    };
  } catch {
    return {
      preferences: DEFAULT_COOKIE_PREFERENCES,
      message: "Les préférences enregistrées ne sont pas accessibles dans ce navigateur.",
    };
  }
};

const CookiePreferences = () => {
  const [settings, setSettings] = useState(readCookiePreferences);
  const { preferences, message } = settings;

  const saveChoice = (nextPreferences: OptionalCookiePreferences) => {
    try {
      window.localStorage.setItem(
        COOKIE_CHOICE_KEY,
        JSON.stringify(nextPreferences),
      );
      setSettings({
        preferences: nextPreferences,
        message: "Vos préférences ont été enregistrées sur cet appareil.",
      });
    } catch {
      setSettings((current) => ({
        ...current,
        message: "Les préférences n'ont pas pu être enregistrées dans ce navigateur.",
      }));
    }
  };

  return (
    <div className="legal-cookie-panel" id="cookie-preferences">
      <div>
        <h3>Vos préférences</h3>
        <p>
          Les cookies strictement nécessaires restent actifs. Choisissez les
          catégories facultatives que vous autorisez. Cette page ne charge
          actuellement aucun outil facultatif de mesure ou de publicité.
        </p>
        {message && (
          <p className="legal-status" role="status" aria-live="polite">
            {message}
          </p>
        )}
      </div>
      <fieldset className="legal-cookie-categories">
        <legend>Catégories de cookies facultatifs</legend>
        <label className="legal-cookie-category">
          <input type="checkbox" checked disabled />
          <span>
            <strong>Cookies strictement nécessaires</strong>
            <small>Fonctionnement essentiel, notamment les sessions et la sécurité.</small>
            <small>Toujours actifs lorsqu'ils sont utilisés</small>
          </span>
        </label>
        {OPTIONAL_COOKIE_CATEGORIES.map((category) => (
          <label className="legal-cookie-category" key={category.id}>
            <input
              type="checkbox"
              checked={preferences[category.id]}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  preferences: {
                    ...current.preferences,
                    [category.id]: event.target.checked,
                  },
                }))
              }
            />
            <span>
              <strong>{category.label}</strong>
              <small>{category.description}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="legal-cookie-actions">
        <button
          type="button"
          className="legal-button legal-button-secondary"
          onClick={() => saveChoice(DEFAULT_COOKIE_PREFERENCES)}
        >
          Tout refuser sauf nécessaires
        </button>
        <button
          type="button"
          className="legal-button legal-button-primary"
          onClick={() =>
            saveChoice({
              preferences: true,
              analytics: true,
              advertising: true,
            })
          }
        >
          Tout accepter
        </button>
        <button
          type="button"
          className="legal-button legal-button-secondary"
          onClick={() => saveChoice(preferences)}
        >
          Enregistrer mes choix
        </button>
      </div>
    </div>
  );
};

const ExternalLink = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
    <ArrowUpRight size={15} aria-hidden="true" />
  </a>
);

const LegalCenter = () => {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({
      block: "start",
    });
  }, [location.hash]);

  return (
    <div className="legal-page">
      <header className="legal-header">
        <Link to="/" className="legal-brand" aria-label={`${APP_NAME}, accueil`}>
          <img src="/favicon.png" alt="" width={32} height={32} />
          <span>{APP_NAME}</span>
        </Link>
        <Link to="/" className="legal-back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          Retour à l'accueil
        </Link>
      </header>

      <main>
        <section className="legal-hero" aria-labelledby="legal-title">
          <p className="legal-eyebrow">INFORMATIONS JURIDIQUES</p>
          <h1 id="legal-title">Centre juridique</h1>
          <p className="legal-hero-lead">
            La confiance commence par la transparence.
          </p>
          <p className="legal-hero-copy">
            Découvrez les règles, les engagements et les informations qui
            encadrent l'utilisation de {APP_NAME}.
          </p>
          <p className="legal-introduction">
            {APP_NAME} est conçu pour faciliter le commerce en ligne dans un
            environnement clair, accessible et fiable. Ces documents expliquent
            les droits, les responsabilités et les règles applicables aux
            personnes qui utilisent notre plateforme. Nous privilégions des
            règles compréhensibles, une information transparente et le respect
            des lois applicables.
          </p>
        </section>

        <section className="legal-completion" aria-label="Informations à compléter">
          <div>
            <span>Exploitant juridique</span>
            <strong>À compléter</strong>
          </div>
          <div>
            <span>Adresse et immatriculation</span>
            <strong>À compléter</strong>
          </div>
          <div>
            <span>Contact officiel</span>
            <strong>À compléter</strong>
          </div>
          <div>
            <span>Tarifs et commissions</span>
            <strong>À confirmer</strong>
          </div>
        </section>

        <div className="legal-layout">
          <nav className="legal-navigation" aria-label="Rubriques juridiques">
            <p>DOCUMENTS</p>
            <ul>
              {DOCUMENTS.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <a href={`#${id}`}>
                    <Icon size={16} aria-hidden="true" />
                    <span>{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="legal-documents">
            {DOCUMENTS.map((document) => (
              <LegalDocumentSection key={document.id} document={document} />
            ))}
          </div>
        </div>
      </main>

      <footer className="legal-footer">
        <p>{APP_NAME} · Centre juridique</p>
        <p>
          Informations générales — à faire relire par un professionnel du droit
          au Togo avant publication définitive.
        </p>
        <Link to="/">Retour à {APP_NAME}</Link>
      </footer>
    </div>
  );
};

const CookiePolicyDetails = () => (
  <div className="legal-cookie-policy">
    <p className="legal-cookie-updated">Dernière mise à jour : à compléter</p>

    <div>
      <h3>1. Qu'est-ce qu'un cookie ?</h3>
      <p>
        Un cookie est un petit fichier ou identifiant enregistré sur le
        navigateur ou l'appareil d'un utilisateur lors de sa visite sur un site
        internet. Il peut notamment conserver certaines informations utiles au
        fonctionnement du service.
      </p>
    </div>

    <div>
      <h3>2. Pourquoi VendorShell utilise-t-il des cookies ?</h3>
      <p>
        Selon les fonctionnalités effectivement activées, VendorShell peut
        utiliser des cookies ou technologies similaires pour :
      </p>
      <ul>
        <li>Maintenir les sessions de connexion.</li>
        <li>Renforcer la sécurité des comptes.</li>
        <li>Mémoriser certaines préférences.</li>
        <li>Faciliter la navigation.</li>
        <li>
          Mesurer l'utilisation de la plateforme lorsque cette fonctionnalité
          est activée et autorisée.
        </li>
      </ul>
    </div>

    <div>
      <h3>3. Catégories de cookies</h3>
      <ul>
        <li>
          <strong>Cookies strictement nécessaires :</strong> ils permettent le
          fonctionnement essentiel de VendorShell, notamment l'authentification
          et la sécurité.
        </li>
        <li>
          <strong>Cookies de préférences :</strong> ils permettent de mémoriser
          certains choix de navigation.
        </li>
        <li>
          <strong>Cookies analytiques :</strong> ils peuvent servir à comprendre
          la fréquentation et améliorer les fonctionnalités.
        </li>
        <li>
          <strong>Cookies publicitaires :</strong> ils peuvent être utilisés
          pour certaines fonctionnalités publicitaires, uniquement si
          VendorShell les met en place et si les conditions légales applicables
          sont respectées.
        </li>
      </ul>
    </div>

    <div>
      <h3>4. Consentement</h3>
      <p>
        Les cookies non essentiels sont désactivés par défaut et ne sont
        activés qu'après le consentement de l'utilisateur lorsque la
        réglementation l'exige. L'utilisateur peut accepter, refuser ou
        personnaliser les catégories facultatives. Le refus des cookies non
        essentiels ne doit pas empêcher l'accès aux fonctionnalités essentielles
        de la plateforme.
      </p>
    </div>

    <div>
      <h3>5. Gestion des préférences</h3>
      <p>
        Vous pouvez modifier ou retirer votre choix à tout moment avec les
        commandes ci-dessous. Le lien « Cookies et préférences » du pied de page
        permet de revenir à cette rubrique. Le choix est mémorisé dans ce
        navigateur ; il n'active aucun outil facultatif actuellement absent de
        VendorShell.
      </p>
    </div>

    <div>
      <h3>6. Durée de conservation</h3>
      <p>
        La durée de vie de chaque cookie dépend de sa fonction. VendorShell doit
        documenter les durées applicables et éviter toute conservation
        excessive. Les durées précises restent à compléter.
      </p>
    </div>

    <div>
      <h3>7. Services tiers</h3>
      <p>
        Certains services techniques intégrés à VendorShell peuvent déposer
        leurs propres cookies ou utiliser des technologies similaires. Les
        prestataires concernés et leurs finalités seront indiqués lorsque ces
        intégrations seront effectivement utilisées.
      </p>
    </div>

    <div>
      <h3>8. Cadre juridique</h3>
      <p>
        Cette politique s'inscrit notamment dans le cadre de la loi togolaise
        n° 2019-014 du 29 octobre 2019 relative à la protection des données à
        caractère personnel, ainsi que des autres règles applicables.{" "}
        <a href="#textes-de-loi">Voir les références et textes officiels.</a>{" "}
        Le texte officiel est également disponible auprès de l'
        <ExternalLink href={PERSONAL_DATA_LAW_URL}>ANCy</ExternalLink>.
      </p>
    </div>

    <div>
      <h3>9. Contact</h3>
      <p>
        Pour toute question concernant les cookies et la confidentialité,
        l'utilisateur pourra contacter VendorShell à l'adresse officielle qui
        sera communiquée dans les mentions légales.
      </p>
    </div>
  </div>
);

const LegalDocumentSection = ({
  document,
}: {
  document: LegalDocument;
}) => {
  const Icon = document.icon;

  return (
    <section
      id={document.id}
      className="legal-document"
      aria-labelledby={`${document.id}-title`}
    >
      <div className="legal-document-heading">
        <span className="legal-document-icon">
          <Icon size={19} aria-hidden="true" />
        </span>
        <p>{document.label}</p>
      </div>
      <h2 id={`${document.id}-title`}>{document.title}</h2>
      <p className="legal-document-intro">{document.intro}</p>

      {document.points && (
        <ul className="legal-points">
          {document.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )}

      {document.paragraphs?.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}

      {document.id === "cookies" && (
        <>
          <CookiePolicyDetails />
          <CookiePreferences />
        </>
      )}
      {document.id === "textes-de-loi" && <LawReferenceList />}

      {document.note && (
        <p className="legal-note">
          <strong>À préciser :</strong> {document.note}
        </p>
      )}
    </section>
  );
};

const LawReferenceList = () => (
  <div className="legal-laws">
    {LAW_REFERENCES.map((law) => (
      <article className="legal-law-card" key={law.title}>
        <h3>{law.title}</h3>
        <p className="legal-law-subtitle">{law.subtitle}</p>
        <p>{law.relevance}</p>
        <ExternalLink href={law.url}>
          Consulter le texte officiel — {law.source}
        </ExternalLink>
        {law.amendment && (
          <ExternalLink href={law.amendment.url}>
            {law.amendment.label}
          </ExternalLink>
        )}
      </article>
    ))}

    <div className="legal-official-portals">
      <ExternalLink href="https://ancy.gouv.tg/reglementations/">
        Répertoire des textes — ANCy
      </ExternalLink>
      <ExternalLink href="https://commerce.gouv.tg/portail-dinformations-commerciales/">
        Portail d'informations commerciales — Ministère du Commerce
      </ExternalLink>
    </div>

    <p className="legal-disclaimer">
      Ces références sont fournies à titre informatif et ne constituent pas un
      avis juridique. Leur application dépend de la situation concernée et des
      dispositions en vigueur. Leur présence ne certifie pas la conformité
      juridique de {APP_NAME}. Sources consultées le 13 décembre 2026 ; les
      versions en vigueur doivent être vérifiées avant publication.
    </p>
  </div>
);

export default LegalCenter;
