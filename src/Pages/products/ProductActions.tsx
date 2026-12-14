import {
  Eye,
  Loader2,
} from "lucide-react";

import { Link } from "react-router-dom";

import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import { t } from "@/lib/locale.fr-TG";

interface Props {
  loading?: boolean;
  isCreating?: boolean;
  isEditing?: boolean;
  onReview: () => void;
  /**
   * Fourni en modale : « Annuler » ferme la fenêtre au lieu de naviguer vers
   * le catalogue, ce qui ferait perdre la saisie sans prévenir.
   */
  onCancel?: () => void;
}

const ProductActions = ({
  loading = false,
  isCreating = false,
  isEditing = false,
  onReview,
  onCancel,
}: Props) => {
  /* =========================================================
     SKELETON
  ========================================================= */

  if (loading) {
    return (
      <section
        className="w-full! min-w-0! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! shadow-[var(--vs-shadow-utility-sm)]! sm:p-[var(--vs-space-5)]!"
        role="status"
        aria-label={t("productForm.actionsLoading")}
      >
        <div className="space-y-[var(--vs-space-2-5)]!">
          <Skeleton className="h-10! w-full! rounded-[var(--vs-radius-xl)]!" />
          <Skeleton className="h-10! w-full! rounded-[var(--vs-radius-xl)]!" />
        </div>
      </section>
    );
  }

  return (
    <section className="w-full! min-w-0! rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]! shadow-[var(--vs-shadow-utility-sm)]! transition-all! duration-200! sm:p-[var(--vs-space-5)]!">
      <div className="flex! flex-col! gap-[var(--vs-space-2-5)]!">
        {/* REVIEW */}

        <Button
          variant="primary"
          type="button"
          disabled={isCreating}
          onClick={onReview}
          className="w-full!"
        >
          {isCreating ? (
            <Loader2
              size={14}
              className="animate-spin!"
            />
          ) : (
            <Eye
              size={14}
              strokeWidth={1.9}
            />
          )}

          {isCreating
            ? isEditing
              ? t("productForm.saving")
              : t("productForm.creating")
            : isEditing
              ? t("productForm.reviewEdit")
              : t("productForm.reviewCreate")}
        </Button>

        {/* CANCEL */}

        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={isCreating}
            className="
              inline-flex!
              h-10!
              w-full!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-xl)]!
              border!
              border-[color:var(--vs-color-border-default)]!
              bg-[color:var(--vs-color-surface-card)]!
              px-[var(--vs-space-4)]!
              text-[length:var(--vs-font-size-11)]!
              font-semibold!
              text-[color:var(--vs-color-neutral-600)]!
              transition-all!
              duration-150!
              hover:border-[color:var(--vs-color-border-strong)]!
              hover:bg-[color:var(--vs-color-surface-subtle)]!
              hover:text-[color:var(--vs-color-text-primary)]!
              disabled:cursor-not-allowed!
              disabled:opacity-50!
            "
          >
            {t("productForm.cancel")}
          </button>
        ) : (
          <Link
            to="/dashboard/marketplace"
            className="
              inline-flex!
              h-10!
              w-full!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-xl)]!
              border!
              border-[color:var(--vs-color-border-default)]!
              bg-[color:var(--vs-color-surface-card)]!
              px-[var(--vs-space-4)]!
              text-[length:var(--vs-font-size-11)]!
              font-semibold!
              text-[color:var(--vs-color-neutral-600)]!
              transition-all!
              duration-150!
              hover:border-[color:var(--vs-color-border-strong)]!
              hover:bg-[color:var(--vs-color-surface-subtle)]!
              hover:text-[color:var(--vs-color-text-primary)]!
              active:scale-[0.99]!
            "
          >
            {t("productForm.cancel")}
          </Link>
        )}

      </div>
    </section>
  );
};

export default ProductActions;