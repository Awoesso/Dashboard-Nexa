import { Check, X } from "lucide-react";
import Button from "@/components/ui/Button";

export type MarketplaceFiltersState = {
  category: string;
  status: string;
  productType: string;
};

type MarketplaceFiltersProps = {
  filters: MarketplaceFiltersState;
  onChange: (
    filters: MarketplaceFiltersState,
  ) => void;
  onClear: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
};

const MarketplaceFilters = ({
  filters,
  onChange,
  onClear,
  mobileOpen = false,
  onCloseMobile,
}: MarketplaceFiltersProps) => {
  const hasFilters =
    filters.category !== "all" ||
    filters.status !== "all" ||
    filters.productType !== "all";

  const updateFilter = (
    key: keyof MarketplaceFiltersState,
    value: string,
  ) => {
    onChange({
      ...filters,
      [key]: value,
    });
  };

  const content = (
    <div className="space-y-[var(--vs-space-5)]!">
      {/* Header */}

      <div className="flex! items-center! justify-between!">
        <div>
          <p className="text-[length:var(--vs-font-size-11)]! font-semibold! text-[color:var(--vs-color-text-primary)]!">
            Filtres
          </p>

          <p className="mt-0.5! text-[length:var(--vs-font-size-9)]! text-[color:var(--vs-color-text-secondary)]!">
            Affinez la liste de vos produits.
          </p>
        </div>

        {hasFilters && (
          <Button
            variant="secondary"
            type="button"
            onClick={onClear}
          >
            Tout effacer
          </Button>
        )}
      </div>

      {/* Category */}

      <FilterGroup
        label="Catégorie"
        value={filters.category}
        options={[
          ["all", "Toutes les catégories"],
          ["electronics", "Électronique"],
          ["fashion", "Mode"],
          ["beauty", "Beauté"],
          ["home", "Maison"],
          ["other", "Autre"],
        ]}
        onChange={(value) =>
          updateFilter("category", value)
        }
      />

      {/* Product type */}

      <FilterGroup
        label="Type de produit"
        value={filters.productType}
        options={[
          ["all", "Tous les produits"],
          ["physical", "Physique"],
          ["digital", "Numérique"],
        ]}
        onChange={(value) =>
          updateFilter("productType", value)
        }
      />

      {/* Status */}

      <FilterGroup
        label="Statut"
        value={filters.status}
        options={[
          ["all", "Tous les statuts"],
          ["published", "Publié"],
          ["draft", "Brouillon"],
          ["archived", "Archivé"],
        ]}
        onChange={(value) =>
          updateFilter("status", value)
        }
      />

      {/* Mobile close */}

      {mobileOpen && (
        <Button
          variant="primary"
          type="button"
          onClick={onCloseMobile}
          className="w-full!"
        >
          <Check size={13} />
          Apply filters
        </Button>
      )}
    </div>
  );

  if (mobileOpen) {
    return (
      <div
        className="
          fixed!
          inset-0!
          z-[90]!
          flex!
          items-end!
          justify-center!
          bg-[color:var(--vs-color-palette-gray-950)]/30!
          p-[var(--vs-space-3)]!
          backdrop-blur-sm!
          sm:hidden!
        "
      >
        <div
          className="
            w-full!
            max-w-lg!
            rounded-[var(--vs-radius-2xl)]!
            border!
            border-[color:var(--vs-color-border-default)]!
            bg-[color:var(--vs-color-surface-card)]!
            p-[var(--vs-space-4)]!
            shadow-[var(--vs-shadow-utility-2xl)]!
            shadow-[color:var(--vs-color-palette-gray-950)]/10!
          "
        >
          <div className="mb-[var(--vs-space-4)]! flex! items-center! justify-between!">
            <p className="font-heading! text-sm! font-semibold! tracking-tight! text-[color:var(--vs-color-text-primary)]!">
              Filters
            </p>

            <button
              type="button"
              onClick={onCloseMobile}
              className="
                flex!
                h-7!
                w-7!
                items-center!
                justify-center!
                rounded-[var(--vs-radius-lg)]!
                text-[color:var(--vs-color-text-muted)]!
                transition-colors!
                hover:bg-[color:var(--vs-color-neutral-100)]!
                hover:text-[color:var(--vs-color-neutral-700)]!
              "
              aria-label="Fermer les filtres"
            >
              <X size={14} />
            </button>
          </div>

          {content}
        </div>
      </div>
    );
  }

  return (
    <aside className="hidden! min-w-0! lg:block!">
      <div className="rounded-[var(--vs-radius-2xl)]! border! border-[color:var(--vs-color-border-default)]! bg-[color:var(--vs-color-surface-card)]! p-[var(--vs-space-4)]!">
        {content}
      </div>
    </aside>
  );
};

type FilterGroupProps = {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
};

const FilterGroup = ({
  label,
  value,
  options,
  onChange,
}: FilterGroupProps) => {
  return (
    <div>
      <p className="mb-[var(--vs-space-2)]! text-[length:var(--vs-font-size-10)]! font-semibold! text-[color:var(--vs-color-neutral-700)]!">
        {label}
      </p>

      <div className="space-y-[var(--vs-space-1)]!">
        {options.map(([optionValue, label]) => {
          const active =
            value === optionValue;

          return (
            <button
              key={optionValue}
              type="button"
              onClick={() =>
                onChange(optionValue)
              }
              className={`
                flex!
                w-full!
                items-center!
                justify-between!
                gap-[var(--vs-space-3)]!
                rounded-[var(--vs-radius-lg)]!
                px-[var(--vs-space-2-5)]!
                py-[var(--vs-space-2)]!
                text-left!
                transition-colors!
                duration-150!
                ${
                  active
                    ? "bg-[color:var(--vs-color-status-info-surface)]! text-[color:var(--vs-color-action-link-text-hover)]!"
                    : "text-[color:var(--vs-color-text-secondary)]! hover:bg-[color:var(--vs-color-surface-subtle)]! hover:text-[color:var(--vs-color-text-primary)]!"
                }
              `}
            >
              <span className="truncate! text-[length:var(--vs-font-size-10)]! font-medium!">
                {label}
              </span>

              {active && (
                <Check
                  size={12}
                  strokeWidth={2.2}
                  className="shrink-0!"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MarketplaceFilters;