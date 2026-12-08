import {
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";

import type { ProductStatus } from "./ProductsNew";

interface ProductHeaderProps {
  status: ProductStatus;
  isEditing?: boolean;
  loading?: boolean;
  showCancelLink?: boolean;
}

const ProductHeaderSkeleton = () => {
  return (
    <header className="min-w-0!">
      <div className="flex! min-w-0! items-center! justify-between! gap-[var(--vs-space-3)]!">
        <div className="min-w-0! flex! items-center! gap-[var(--vs-space-2-5)]!">
          <div className="skeleton h-8! w-8! shrink-0! rounded-[var(--vs-radius-lg)]!" />

          <div className="min-w-0! space-y-[var(--vs-space-1-5)]!">
            <div className="skeleton h-4! w-32! rounded-[var(--vs-radius-md)]!" />
            <div className="skeleton h-2.5! w-44! max-w-full! rounded-[var(--vs-radius-md)]!" />
          </div>
        </div>

        <div className="flex! shrink-0! items-center! gap-[var(--vs-space-2)]!">
          <div className="skeleton hidden! h-9! w-20! rounded-[var(--vs-radius-lg)]! sm:block!" />
          <div className="skeleton h-9! w-24! rounded-[var(--vs-radius-lg)]!" />
        </div>
      </div>
    </header>
  );
};

const ProductHeader = ({
  status,
  isEditing = false,
  loading = false,
  showCancelLink = true,
}: ProductHeaderProps) => {
  if (loading) {
    return <ProductHeaderSkeleton />;
  }

  const isPublished = status === "published";

  return (
    <header className="min-w-0!">
      <div
        className="
          flex!
          min-w-0!
          items-center!
          justify-between!
          gap-[var(--vs-space-3)]!
        "
      >
        {/* LEFT */}

        <div className="flex! min-w-0! items-center! gap-[var(--vs-space-2-5)]!">
        

          <div className="min-w-0!">
            <div className="flex! min-w-0! items-center! gap-[var(--vs-space-2)]!">
             

              <h1
            className="app-page-title text-[color:var(--vs-color-text-primary)]!"
              >
                {isEditing ? "Modifier le produit" : "Nouveau produit"}
              </h1>

            
            </div>

            <p className="app-page-description mt-[var(--vs-space-1)]! text-[color:var(--vs-color-text-secondary)]!">
              {isEditing
                ? "Modifiez les informations, le stock et les images du produit."
                : "Créez et configurez votre produit."}
            </p>
          </div>
        </div>

        {/* ACTIONS */}

        <div className="flex! shrink-0! items-center! gap-[var(--vs-space-1-5)]!">
          {showCancelLink && (
            <Link
              to="/dashboard/home"
              className="
              hidden!
              h-9!
              items-center!
              justify-center!
              gap-[var(--vs-space-1-5)]!
              rounded-[var(--vs-radius-full)]!
              border!
              border-[color:var(--vs-color-border-default)]!
              bg-[color:var(--vs-color-surface-card)]!
              px-[var(--vs-space-3)]!
              text-[length:var(--vs-font-size-10)]!
              font-semibold!
              text-[color:var(--vs-color-action-secondary-text)]!
              transition-all!
              duration-150!
              hover:border-[color:var(--vs-color-border-strong)]!
              hover:bg-[color:var(--vs-color-surface-subtle)]!
              hover:text-[color:var(--vs-color-text-primary)]!
              active:scale-[0.98]!
              sm:inline-flex!
            "
            >
              Annuler
            </Link>
          )}

      
          {isPublished && (
            <div
              className="
                hidden!
                items-center!
                gap-[var(--vs-space-1)]!
                text-[length:var(--vs-font-size-9)]!
                font-medium!
                text-[color:var(--vs-color-status-success-text)]!
                lg:flex!
              "
            >
              <CheckCircle2
                size={12}
                strokeWidth={1.9}
              />
              Ready
            </div>
          )}
        </div>
      </div>

      <div className="mt-[var(--vs-space-3)]! h-px! w-full! bg-[color:var(--vs-color-border-subtle)]!" />
    </header>
  );
};

export default ProductHeader;