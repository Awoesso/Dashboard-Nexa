import {
  Check,
  Globe,
  Lock,
} from "lucide-react";

import type { ReactNode } from "react";
import type { ProductStatus } from "./ProductsNew";

interface Props {
  status: ProductStatus;
  onChange: (status: ProductStatus) => void;
  loading?: boolean;
}

const ProductPublication = ({
  status,
  onChange,
  loading = false,
}: Props) => {
  /* =========================================================
     SKELETON
  ========================================================= */

  if (loading) {
    return (
      <section
        className="w-full! min-w-0! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! shadow-[var(--vs-shadow-utility-sm)]! sm:p-[var(--vs-space-5)]!"
        role="status"
        aria-label="Chargement de la publication"
      >
        <div className="space-y-[var(--vs-space-3)]!">
          <div className="skeleton h-3.5! w-24! rounded-[var(--vs-radius-md)]!" />

          <div className="skeleton h-[66px]! w-full! rounded-[var(--vs-radius-2xl)]!" />

          <div className="skeleton h-[66px]! w-full! rounded-[var(--vs-radius-2xl)]!" />
        </div>
      </section>
    );
  }

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <section className="w-full! min-w-0! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! shadow-[var(--vs-shadow-utility-sm)]! transition-all! duration-200! sm:p-[var(--vs-space-5)]!">
      <div className="mb-[var(--vs-space-4)]!">
        <h2 className="app-section-title text-[color:var(--vs-color-text-primary)]!">
          Publication
        </h2>

        <p className="mt-0.5! text-[length:var(--vs-font-size-10)]! font-medium! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-11)]!">
          Choisissez la manière dont ce produit apparaîtra dans votre boutique.
        </p>
      </div>

      <div className="space-y-[var(--vs-space-2)]!">
        <PublicationOption
          active={status === "draft"}
          icon={<Lock size={15} strokeWidth={1.9} />}
          title="Brouillon"
          description="Le produit reste privé."
          onClick={() => onChange("draft")}
        />

        <PublicationOption
          active={status === "published"}
          icon={<Globe size={15} strokeWidth={1.9} />}
          title="Publié"
          description="Le produit est visible dans votre boutique."
          onClick={() => onChange("published")}
        />
        {status === "archived" && (
          <PublicationOption
            active
            icon={<Lock size={15} strokeWidth={1.9} />}
            title="Archivé"
            description="Le produit reste indisponible dans votre boutique."
            onClick={() => onChange("archived")}
          />
        )}
      </div>
    </section>
  );
};

interface PublicationOptionProps {
  active: boolean;
  icon: ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}

const PublicationOption = ({
  active,
  icon,
  title,
  description,
  onClick,
}: PublicationOptionProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`
        flex!
        w-full!
        min-w-0!
        items-center!
        justify-between!
        gap-[var(--vs-space-3)]!
        rounded-[var(--vs-radius-2xl)]!
        border!
        p-[var(--vs-space-3)]!
        text-left!
        transition-all!
        duration-150!
        active:scale-[0.99]!
        focus:outline-none!
        focus:ring-2!
        focus:ring-[color:var(--vs-color-focus-ring)]/20!
        ${
          active
            ? "border-[color:var(--vs-color-status-info-border)]! bg-[color:var(--vs-color-state-selected-surface)]/50! ring-1! ring-[color:var(--vs-color-primary-500)]/20!"
            : "border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-canvas)]! hover:border-[color:var(--vs-color-border-strong)]! hover:bg-[color:var(--vs-color-surface-card)]!"
        }
      `}
    >
      <div className="flex! min-w-0! flex-1! items-center! gap-[var(--vs-space-2-5)]!">
        {/* ICON */}

        <span
          className={`
            flex!
            h-8!
            w-8!
            shrink-0!
            items-center!
            justify-center!
            rounded-[var(--vs-radius-xl)]!
            border!
            transition-colors!
            duration-150!
            ${
              active
                ? "border-[color:var(--vs-color-status-info-border)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-action-link-text)]!"
                : "border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! text-[color:var(--vs-color-text-secondary)]!"
            }
          `}
        >
          {icon}
        </span>

        {/* TEXT */}

        <span className="min-w-0!">
          <span
            className={`
              block!
              truncate!
              text-[length:var(--vs-font-size-11)]!
              font-semibold!
              sm:text-xs!
              ${
                active
                  ? "text-[color:var(--vs-color-action-link-text-hover)]!"
                  : "text-[color:var(--vs-color-text-primary)]!"
              }
            `}
          >
            {title}
          </span>

          <span className="mt-0.5! block! truncate! text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-secondary)]! sm:text-[length:var(--vs-font-size-10)]!">
            {description}
          </span>
        </span>
      </div>

      {/* CHECK */}

      <span
        className={`
          flex!
          h-5!
          w-5!
          shrink-0!
          items-center!
          justify-center!
          rounded-[var(--vs-radius-full)]!
          border!
          transition-all!
          duration-150!
          ${
            active
              ? "border-[color:var(--vs-color-primary-600)]! bg-[color:var(--vs-color-action-primary-background)]! text-[color:var(--vs-color-neutral-0)]!"
              : "border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! text-transparent!"
          }
        `}
      >
        <Check
          size={11}
          strokeWidth={3}
        />
      </span>
    </button>
  );
};

export default ProductPublication;