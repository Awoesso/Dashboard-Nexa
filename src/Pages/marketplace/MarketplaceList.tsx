import ProductRow, {
  type MarketplaceProduct,
  ProductRowSkeleton,
} from "./ProductRow";

type MarketplaceListProps = {
  products: MarketplaceProduct[];
  ownStoreId?: string | null;
  isLoading?: boolean;
  onDelete?: (
    product: MarketplaceProduct,
  ) => void;
};

const MarketplaceListSkeleton = () => {
  const rows = Array.from(
    { length: 6 },
    (_, index) => index,
  );

  return (
    <section className="min-w-0!">
      {/* =================================================
          HEADER
      ================================================= */}

      <div
        className="
          hidden!
          items-center!
          gap-[var(--vs-space-4)]!
          px-[var(--vs-space-4)]!
          pb-[var(--vs-space-2-5)]!
          text-[length:var(--vs-font-size-9)]!
          font-semibold!
          uppercase!
          tracking-[0.04em]!
          text-[color:var(--vs-color-text-secondary)]!
          sm:flex!
        "
      >
        <div className="min-w-0! flex-1!">
          Produit
        </div>

        <div className="w-28! shrink-0!">
          Price
        </div>

        <div className="w-16! shrink-0!">
          Sales
        </div>

        <div className="w-16! shrink-0!">
          Views
        </div>

        <div className="w-24! shrink-0!">
          Statut
        </div>

        <div className="w-16! shrink-0!" />
      </div>

      {/* =================================================
          LIST SKELETON
      ================================================= */}

      <div
        className="
          min-w-0!
          overflow-hidden!
          rounded-[var(--vs-radius-2xl)]!
          border!
          border-[color:var(--vs-color-border-default)]!
          bg-[color:var(--vs-color-surface-card)]!
        "
      >
        {rows.map((row) => (
          <ProductRowSkeleton
            key={row}
          />
        ))}
      </div>

      <div className="mt-[var(--vs-space-2-5)]! px-[var(--vs-space-1)]!">
        <div className="skeleton! h-2.5! w-16!" />
      </div>
    </section>
  );
};

const MarketplaceList = ({
  products,
  ownStoreId,
  isLoading = false,
  onDelete,
}: MarketplaceListProps) => {
  if (isLoading) {
    return (
      <MarketplaceListSkeleton />
    );
  }

  return (
    <section className="relative! min-w-0!">
      {/* =================================================
          HEADER
      ================================================= */}

      <div
        className="
          hidden!
          items-center!
          gap-[var(--vs-space-4)]!
          px-[var(--vs-space-4)]!
          pb-[var(--vs-space-2-5)]!
          text-[length:var(--vs-font-size-9)]!
          font-semibold!
          uppercase!
          tracking-[0.04em]!
          text-[color:var(--vs-color-text-secondary)]!
          sm:flex!
        "
      >
        <div className="min-w-0! flex-1!">
          Produit
        </div>

        <div className="w-28! shrink-0!">
          Price
        </div>

        <div className="w-16! shrink-0!">
          Sales
        </div>

        <div className="w-16! shrink-0!">
          Views
        </div>

        <div className="w-24! shrink-0!">
          Status
        </div>

        <div className="w-16! shrink-0!" />
      </div>

      {/* =================================================
          PRODUCTS
      ================================================= */}

      <div
        className="
          relative!
          min-w-0!
          overflow-visible!
          rounded-[var(--vs-radius-2xl)]!
          border!
          border-[color:var(--vs-color-border-default)]!
          bg-[color:var(--vs-color-surface-card)]!
        "
      >
        {products.map((product) => (
          <ProductRow
            key={product.id}
            product={product}
            ownStoreId={ownStoreId}
            onDelete={onDelete}
          />
        ))}
      </div>

      {/* =================================================
          FOOTER
      ================================================= */}

      <div className="mt-[var(--vs-space-2-5)]! flex! min-h-4! items-center! justify-between! px-[var(--vs-space-1)]!">
        <span className="text-[length:var(--vs-font-size-9)]! font-medium! text-[color:var(--vs-color-text-muted)]!">
          {products.length}{" "}
          {products.length === 1
            ? "product"
            : "products"}
        </span>
      </div>
    </section>
  );
};

export default MarketplaceList;