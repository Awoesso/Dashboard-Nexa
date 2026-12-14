import { reveal } from "./reveal";

type PublicSectionHeadingProps = {
  /** Doit correspondre à l'`aria-labelledby` de la section. */
  id?: string;
  eyebrow: string;
  title: string;
  description?: string;
  align?: "left" | "center";
};

/**
 * Titre de section de la landing.
 * Reprend le rythme de l'accueil : petit libellé en capitales, titre large,
 * description en `text-[length:var(--vs-font-size-15)]`.
 */
const PublicSectionHeading = ({
  id,
  eyebrow,
  title,
  description,
  align = "left",
}: PublicSectionHeadingProps) => (
  <div
    {...reveal(0)}
    className={`flex max-w-2xl flex-col gap-[var(--vs-space-3)] ${
      align === "center" ? "mx-auto items-center text-center" : ""
    }`}
  >
    <p className="inline-flex items-center gap-[var(--vs-space-2)] text-[length:var(--vs-font-size-12)] font-semibold uppercase tracking-[0.14em] text-[color:var(--public-accent)] sm:text-[length:var(--vs-font-size-13)]">
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-[var(--vs-radius-full)] bg-[color:var(--public-accent)]"
      />
      {eyebrow}
    </p>

    <h2
      id={id}
      className="text-[length:var(--vs-font-size-24)] font-semibold leading-[1.15] tracking-tight text-balance text-[color:var(--public-ink)] sm:text-[length:var(--vs-font-size-36)]"
    >
      {title}
    </h2>

    {description && (
      <p className="text-[length:var(--vs-font-size-15)] leading-6 text-[color:var(--public-muted)]">
        {description}
      </p>
    )}
  </div>
);

export default PublicSectionHeading;
