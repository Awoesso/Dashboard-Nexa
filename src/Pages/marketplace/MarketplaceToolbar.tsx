import {
  ArrowDownUp,
  Search,
  X,
} from "lucide-react";

type MarketplaceToolbarProps = {
  search: string;
  sort: string;
  onSearchChange: (value: string) => void;
  onSortChange: (value: string) => void;
  isLoading?: boolean;
};

const MarketplaceToolbarSkeleton = () => {
  return (
    <div
      className="
        flex!
        min-w-0!
        flex-col!
        gap-[var(--vs-space-3)]!
        sm:flex-row!
        sm:items-center!
        sm:justify-between!
      "
    >
      <div className="skeleton h-10! w-full! rounded-[var(--vs-radius-lg)]! sm:max-w-[var(--vs-size-search-max-width)]!" />

      <div className="skeleton h-10! w-28! shrink-0! rounded-[var(--vs-radius-lg)]!" />
    </div>
  );
};

const MarketplaceToolbar = ({
  search,
  sort,
  onSearchChange,
  onSortChange,
  isLoading = false,
}: MarketplaceToolbarProps) => {
  if (isLoading) {
    return <MarketplaceToolbarSkeleton />;
  }

  return (
    <div
      className="
        flex!
        min-w-0!
        flex-col!
        gap-[var(--vs-space-3)]!
        sm:flex-row!
        sm:items-center!
        sm:justify-between!
      "
    >
      {/* SEARCH */}

      <div className="relative! min-w-0! flex-1! sm:max-w-[var(--vs-size-search-max-width)]!">
        <Search
          size={14}
          strokeWidth={1.8}
          className="
            pointer-events-none!
            absolute!
            left-3!
            top-1/2!
            -translate-y-1/2!
            text-[color:var(--vs-color-text-muted)]!
          "
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            onSearchChange(
              event.target.value,
            )
          }
       
                placeholder="Rechercher..."
                className="
                  h-9!
                  w-[60%]!
                  rounded-[var(--vs-radius-full)]!
                  border!
                  border-[color:var(--vs-color-border-default)]!
                  bg-[color:var(--vs-color-surface-card)]!
                  pl-9!
                  pr-[var(--vs-space-3)]!
                  text-xs!
                  font-semibold!
                  text-[color:var(--vs-color-neutral-800)]!
                  outline-none!
                  placeholder:font-medium!
                  placeholder:text-[color:var(--vs-color-text-muted)]!
                  transition-all!
                  duration-150!
                  focus:border-[color:var(--vs-color-border-strong)]!
                  focus:ring-2!
                  focus:ring-[color:var(--vs-color-palette-gray-900)]/5!
                "
        />

        {search && (
          <button
            type="button"
            onClick={() =>
              onSearchChange("")
            }
            aria-label="Effacer la recherche"
            className="
              absolute!
              right-2.5!
              top-1/2!
              inline-flex!
              h-6!
              w-6!
              -translate-y-1/2!
              items-center!
              justify-center!
              rounded-[var(--vs-radius-md)]!
              text-[color:var(--vs-color-text-muted)]!
              transition-colors!
              duration-150!
              hover:bg-[color:var(--vs-color-neutral-100)]!
              hover:text-[color:var(--vs-color-neutral-700)]!
            "
          >
            <X
              size={12}
              strokeWidth={1.8}
            />
          </button>
        )}
      </div>

      {/* SORT */}

      <div className="relative! shrink-0!">
        <ArrowDownUp
          size={13}
          strokeWidth={1.8}
          className="
            pointer-events-none!
            absolute!
            left-3!
            top-1/2!
            -translate-y-1/2!
            text-[color:var(--vs-color-text-muted)]!
          "
        />

        <select
          value={sort}
          onChange={(event) =>
            onSortChange(
              event.target.value,
            )
          }
          className="
            h-10!
            w-full!
            appearance-none!
            rounded-[var(--vs-radius-lg)]!
            border!
            border-[color:var(--vs-color-border-default)]!
            bg-[color:var(--vs-color-surface-card)]!
            pl-[var(--vs-space-8)]!
            pr-[var(--vs-space-8)]!
            text-[length:var(--vs-font-size-10)]!
            font-semibold!
            text-[color:var(--vs-color-neutral-600)]!
            outline-none!
            transition-all!
            duration-150!
             focus:border-[color:var(--vs-color-border-strong)]!
                  focus:ring-2!
                  focus:ring-[color:var(--vs-color-palette-gray-900)]/5!
            sm:w-auto!
            sm:min-w-[118px]!
          "
        >
          <option value="newest">
            Newest
          </option>

          <option value="oldest">
            Oldest
          </option>

          <option value="price-low">
            Price: Low
          </option>

          <option value="price-high">
            Price: High
          </option>

          <option value="best-selling">
            Best selling
          </option>
        </select>
      </div>
    </div>
  );
};

export default MarketplaceToolbar;