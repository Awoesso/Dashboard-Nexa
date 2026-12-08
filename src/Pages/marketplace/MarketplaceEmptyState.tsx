import {
  PackageSearch,
  RotateCcw,
  SearchX,
} from "lucide-react";
import Button from "@/components/ui/Button";

type MarketplaceEmptyStateProps = {
  hasFilters?: boolean;
  onClearFilters?: () => void;
};

const MarketplaceEmptyState = ({
  hasFilters = false,
  onClearFilters,
}: MarketplaceEmptyStateProps) => {
  return (
    <div
      className="
        flex!
        min-h-[var(--vs-size-empty-state-min-height)]!
        items-center!
        justify-center!
        px-[var(--vs-space-4)]!
        py-[var(--vs-space-10)]!
        sm:min-h-[var(--vs-size-empty-state-min-height-responsive)]!
      "
    >
      <div className="w-full! max-w-sm! text-center!">
        <div
          className="
            mx-auto!
            flex!
            h-11!
            w-11!
            items-center!
            justify-center!
            rounded-[var(--vs-radius-xl)]!
            border!
            border-[color:var(--vs-color-border-default)]!
            bg-[color:var(--vs-color-surface-card)]!
            text-[color:var(--vs-color-text-muted)]!
          "
        >
          {hasFilters ? (
            <SearchX
              size={20}
              strokeWidth={1.7}
            />
          ) : (
            <PackageSearch
              size={20}
              strokeWidth={1.7}
            />
          )}
        </div>

        <h3
          className="
            mt-[var(--vs-space-3)]!
            app-section-title
            text-[color:var(--vs-color-text-primary)]!
          "
        >
          {hasFilters
            ? "Aucun produit trouvé"
            : "Vous n’avez pas encore de produit"}
        </h3>

        <p
          className="
            mt-[var(--vs-space-1-5)]!
            app-section-description
            text-[color:var(--vs-color-text-secondary)]!
          "
        >
          {hasFilters
            ? "Veuillez modifier votre recherche ou l’effacer pour afficher d’autres produits."
            : "Ajoutez votre premier produit pour commencer à développer votre catalogue."}
        </p>

        {hasFilters &&
          onClearFilters && (
            <Button
              variant="secondary"
              type="button"
              onClick={onClearFilters}
              className="mt-[var(--vs-space-4)]!"
            >
              <RotateCcw
                size={12}
                strokeWidth={1.9}
              />

              Effacer la recherche
            </Button>
          )}
      </div>
    </div>
  );
};

export default MarketplaceEmptyState;